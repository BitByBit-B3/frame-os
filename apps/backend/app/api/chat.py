import json
from collections.abc import AsyncIterator
from typing import Any, Literal

from fastapi import APIRouter, Depends
from fastapi.responses import StreamingResponse
from pydantic import BaseModel

from app.core import project_context
from app.core.llm.base import ChatMessage, LLMProvider
from app.core.llm.factory import provider_from_header
from app.core.prompts import CHAT_SYSTEM_PROMPT
from app.core.tools import TIMELINE_TOOLS

router = APIRouter(prefix="/chat", tags=["chat"])


class IncomingMessage(BaseModel):
    role: Literal["system", "user", "assistant"]
    content: str


class ChatRequest(BaseModel):
    messages: list[IncomingMessage]
    project_id: str | None = None
    asset_id: str | None = None
    timeline: dict[str, Any] | None = None


async def _sse_stream(
    messages: list[ChatMessage],
    provider: LLMProvider,
    tools: list[dict[str, Any]] | None,
) -> AsyncIterator[str]:
    yield f"event: provider\ndata: {json.dumps({'name': provider.name})}\n\n"
    async for chunk in provider.chat(messages, stream=True, tools=tools):
        if chunk.delta:
            yield f"data: {json.dumps({'type': 'text-delta', 'delta': chunk.delta})}\n\n"
        if chunk.tool_call:
            payload = {
                "type": "tool-call",
                "tool_call": {
                    "id": chunk.tool_call.id,
                    "name": chunk.tool_call.name,
                    "arguments": chunk.tool_call.arguments,
                },
            }
            yield f"data: {json.dumps(payload)}\n\n"
        if chunk.done:
            yield f"data: {json.dumps({'type': 'done'})}\n\n"
            return


@router.post("")
async def chat(
    request: ChatRequest,
    provider: LLMProvider = Depends(provider_from_header),
) -> StreamingResponse:
    context_str = await project_context.build_for_chat(request.project_id)
    system_parts = [CHAT_SYSTEM_PROMPT]
    if context_str:
        system_parts.append(context_str)
    if request.timeline is not None:
        system_parts.append(
            "Current timeline JSON:\n" + json.dumps(request.timeline, default=str)
        )
    if request.asset_id:
        system_parts.append(f"Active asset_id: {request.asset_id}")

    typed: list[ChatMessage] = [
        ChatMessage(role="system", content="\n\n".join(system_parts))
    ]
    for m in request.messages:
        typed.append(ChatMessage(role=m.role, content=m.content))

    return StreamingResponse(
        _sse_stream(typed, provider, TIMELINE_TOOLS),
        media_type="text/event-stream",
        headers={"X-Accel-Buffering": "no", "Cache-Control": "no-cache"},
    )
