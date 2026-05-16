import json
import re
from collections.abc import AsyncIterator
from typing import Any, Literal

import structlog
from fastapi import APIRouter, Depends
from fastapi.responses import StreamingResponse
from pydantic import BaseModel

from app.core import project_context
from app.core.crew import CAPTIONER, EDITOR, PLANNER, CrewRole, role_for
from app.core.llm.base import ChatMessage, LLMProvider
from app.core.llm.factory import provider_from_header

log = structlog.get_logger()

router = APIRouter(prefix="/crew", tags=["crew"])


class IncomingMessage(BaseModel):
    role: Literal["system", "user", "assistant"]
    content: str


class CrewRequest(BaseModel):
    messages: list[IncomingMessage]
    project_id: str | None = None
    asset_id: str | None = None
    timeline: dict[str, Any] | None = None


class PlanStep(BaseModel):
    role: Literal["editor", "captioner"]
    goal: str


def _sse(event: str, payload: dict[str, Any]) -> str:
    return f"event: {event}\ndata: {json.dumps(payload)}\n\n"


def _build_context_block(
    timeline: dict[str, Any] | None,
    asset_id: str | None,
    project_context_text: str = "",
) -> str:
    parts: list[str] = []
    if project_context_text:
        parts.append(project_context_text)
    if timeline is not None:
        parts.append("current timeline JSON:\n" + json.dumps(timeline, default=str))
    if asset_id:
        parts.append(f"active asset_id: {asset_id}")
    return "\n\n".join(parts) if parts else "no timeline loaded yet"


def _last_user_text(messages: list[IncomingMessage]) -> str:
    for m in reversed(messages):
        if m.role == "user":
            return m.content
    return ""


def _extract_plan_json(text: str) -> dict[str, Any] | None:
    cleaned = text.strip()
    if cleaned.startswith("```"):
        cleaned = re.sub(r"^```[a-zA-Z]*\n?", "", cleaned)
        cleaned = re.sub(r"\n?```$", "", cleaned)
    try:
        return json.loads(cleaned)
    except json.JSONDecodeError:
        pass
    match = re.search(r"\{[\s\S]*\}", cleaned)
    if not match:
        return None
    try:
        return json.loads(match.group(0))
    except json.JSONDecodeError:
        return None


async def _run_role(
    role: CrewRole,
    goal: str,
    context_block: str,
    user_request: str,
    provider: LLMProvider,
) -> AsyncIterator[str]:
    yield _sse("agent-start", {"role": role.name, "label": role.label, "goal": goal})

    messages = [
        ChatMessage(role="system", content=role.system_prompt),
        ChatMessage(role="system", content=context_block),
        ChatMessage(
            role="user",
            content=(
                f"original user request: {user_request}\n\nyour assigned goal: {goal}"
            ),
        ),
    ]

    summary_text = ""
    tools = role.allowed_tools or None

    async for chunk in provider.chat(messages, stream=True, tools=tools):
        if chunk.delta:
            summary_text += chunk.delta
            yield _sse(
                "agent-thinking",
                {"role": role.name, "delta": chunk.delta},
            )
        if chunk.tool_call:
            yield _sse(
                "tool-call",
                {
                    "role": role.name,
                    "tool_call": {
                        "id": chunk.tool_call.id,
                        "name": chunk.tool_call.name,
                        "arguments": chunk.tool_call.arguments,
                    },
                },
            )
        if chunk.done:
            break

    yield _sse(
        "agent-done",
        {"role": role.name, "summary": summary_text.strip()[:400]},
    )


async def _planner_stream(
    user_request: str,
    context_block: str,
    provider: LLMProvider,
) -> AsyncIterator[tuple[str, list[PlanStep] | None, str | None]]:
    yield (
        _sse(
            "agent-start",
            {"role": PLANNER.name, "label": PLANNER.label, "goal": user_request},
        ),
        None,
        None,
    )

    messages = [
        ChatMessage(role="system", content=PLANNER.system_prompt),
        ChatMessage(role="system", content=context_block),
        ChatMessage(role="user", content=user_request),
    ]

    raw = ""
    async for chunk in provider.chat(messages, stream=True, tools=None):
        if chunk.delta:
            raw += chunk.delta
            yield (
                _sse("agent-thinking", {"role": PLANNER.name, "delta": chunk.delta}),
                None,
                None,
            )
        if chunk.done:
            break

    parsed = _extract_plan_json(raw) or {}
    steps_raw = parsed.get("plan") or []
    summary = str(parsed.get("summary") or "").strip()

    steps: list[PlanStep] = []
    for step in steps_raw:
        if not isinstance(step, dict):
            continue
        role_name = str(step.get("role", "")).strip().lower()
        goal = str(step.get("goal", "")).strip()
        if role_name in ("editor", "captioner") and goal:
            steps.append(PlanStep(role=role_name, goal=goal))  # type: ignore[arg-type]

    yield (
        _sse(
            "agent-done",
            {
                "role": PLANNER.name,
                "summary": summary or "plan ready",
                "plan": [s.model_dump() for s in steps],
            },
        ),
        steps,
        summary,
    )


async def _crew_stream(
    user_request: str,
    context_block: str,
    provider: LLMProvider,
) -> AsyncIterator[str]:
    yield _sse("provider", {"name": provider.name})

    steps: list[PlanStep] = []
    planner_summary = ""

    try:
        async for sse_event, maybe_steps, maybe_summary in _planner_stream(
            user_request, context_block, provider
        ):
            yield sse_event
            if maybe_steps is not None:
                steps = maybe_steps
            if maybe_summary is not None:
                planner_summary = maybe_summary
    except Exception as exc:  # noqa: BLE001
        log.warning("crew.planner.failed", error=str(exc))
        yield _sse(
            "agent-done",
            {"role": PLANNER.name, "summary": f"planner crashed: {exc}", "plan": []},
        )

    if not steps:
        yield _sse(
            "crew-done",
            {
                "summary": planner_summary
                or "couldnt build a plan from that one — try a more specific ask",
            },
        )
        return

    for step in steps:
        role = role_for(step.role)
        if role is None or role.name == PLANNER.name:
            continue
        try:
            async for ev in _run_role(
                role=role,
                goal=step.goal,
                context_block=context_block,
                user_request=user_request,
                provider=provider,
            ):
                yield ev
        except Exception as exc:  # noqa: BLE001
            log.warning("crew.role.failed", role=role.name, error=str(exc))
            yield _sse(
                "agent-done",
                {"role": role.name, "summary": f"{role.name} crashed: {exc}"},
            )

    yield _sse(
        "crew-done",
        {"summary": planner_summary or f"ran {len(steps)} specialist step(s)"},
    )


@router.post("")
async def crew(
    request: CrewRequest,
    provider: LLMProvider = Depends(provider_from_header),
) -> StreamingResponse:
    user_request = _last_user_text(request.messages)
    project_text = await project_context.build_for_chat(request.project_id)
    context_block = _build_context_block(
        request.timeline, request.asset_id, project_text
    )

    return StreamingResponse(
        _crew_stream(user_request, context_block, provider),
        media_type="text/event-stream",
        headers={"X-Accel-Buffering": "no", "Cache-Control": "no-cache"},
    )


__all__ = ["router", "PLANNER", "EDITOR", "CAPTIONER"]
