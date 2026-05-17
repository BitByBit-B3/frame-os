from __future__ import annotations

import json
import re
from typing import Literal

import structlog
from fastapi import APIRouter, HTTPException, status
from pydantic import BaseModel

from app.core.llm.base import ChatMessage
from app.core.llm.factory import get_provider
from app.models.timeline import Caption

log = structlog.get_logger()
router = APIRouter(prefix="/captions", tags=["captions"])


CaptionStyle = Literal[
    "mrbeast", "submagic", "casual", "documentary", "viral", "minimal"
]


class RestyleCaptionsRequest(BaseModel):
    captions: list[Caption]
    style: CaptionStyle


class RestyleCaptionsResponse(BaseModel):
    captions: list[Caption]
    stubbed: bool


_STYLE_RULES: dict[str, str] = {
    "mrbeast": (
        "ALL CAPS only. Max 4 words per caption. Use exclamation points when "
        "the moment is emotional or hyped. Short, punchy, viral-style energy."
    ),
    "submagic": (
        "1 to 3 words per caption. Emoji-free. Hooky and snappy. "
        "Capitalize the first letter only of the first word."
    ),
    "casual": (
        "Conversational tone in normal sentence case. Keep meaning intact. "
        "No emoji. Light and natural."
    ),
    "documentary": (
        "Full sentences with proper capitalization and punctuation. "
        "Neutral, narrator-style tone."
    ),
    "viral": (
        "2 to 5 words per caption. Surprise / curiosity tone. No emoji. "
        "Mixed case, hook-oriented phrasing."
    ),
    "minimal": (
        "1 to 2 words per caption. Lowercase only. No punctuation, no emoji."
    ),
}


def _build_prompt(captions: list[Caption], style: str) -> str:
    rule = _STYLE_RULES[style]
    rows = [{"idx": i, "text": c.text} for i, c in enumerate(captions)]
    return (
        "You rewrite video captions in a target style while preserving meaning.\n\n"
        f"Style: {style}\nRules: {rule}\n\n"
        "Input captions (do not reorder, do not change indexes):\n"
        f"{json.dumps(rows, ensure_ascii=False)}\n\n"
        "Return ONLY a JSON array of objects with keys idx and text. "
        'Example: [{"idx":0,"text":"new caption"}, ...]. '
        "Do not wrap in markdown fences. Do not include any prose."
    )


def _extract_json_array(raw: str) -> list[dict[str, object]] | None:
    text = raw.strip()
    if text.startswith("```"):
        text = re.sub(r"^```[a-zA-Z]*\n?", "", text)
        text = re.sub(r"\n?```$", "", text)
    try:
        parsed = json.loads(text)
    except json.JSONDecodeError:
        match = re.search(r"\[[\s\S]*\]", text)
        if not match:
            return None
        try:
            parsed = json.loads(match.group(0))
        except json.JSONDecodeError:
            return None
    if not isinstance(parsed, list):
        return None
    rows: list[dict[str, object]] = []
    for entry in parsed:
        if isinstance(entry, dict):
            rows.append(entry)
    return rows


@router.post("/restyle", response_model=RestyleCaptionsResponse)
async def restyle_captions(payload: RestyleCaptionsRequest) -> RestyleCaptionsResponse:
    if payload.style not in _STYLE_RULES:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"unknown style: {payload.style}",
        )
    if not payload.captions:
        return RestyleCaptionsResponse(captions=[], stubbed=False)

    provider = get_provider("local")
    prompt = _build_prompt(payload.captions, payload.style)
    messages = [
        ChatMessage(
            role="system",
            content=(
                "You are a precise caption-style rewriter. "
                "You always output a JSON array and never include commentary."
            ),
        ),
        ChatMessage(role="user", content=prompt),
    ]

    raw = ""
    try:
        async for chunk in provider.chat(messages, stream=True, tools=None):
            if chunk.delta:
                raw += chunk.delta
            if chunk.done:
                break
    except Exception as exc:
        log.warning("frameos.captions.restyle_provider_error", error=str(exc))
        return RestyleCaptionsResponse(captions=payload.captions, stubbed=True)

    rows = _extract_json_array(raw)
    if not rows:
        log.warning("frameos.captions.restyle_unparseable", raw=raw[:200])
        return RestyleCaptionsResponse(captions=payload.captions, stubbed=True)

    edits: dict[int, str] = {}
    for row in rows:
        idx_raw = row.get("idx")
        text_raw = row.get("text")
        try:
            idx = int(idx_raw)  # type: ignore[arg-type]
        except (TypeError, ValueError):
            continue
        if not isinstance(text_raw, str):
            continue
        cleaned = text_raw.strip()
        if not cleaned:
            continue
        if 0 <= idx < len(payload.captions):
            edits[idx] = cleaned

    if not edits:
        return RestyleCaptionsResponse(captions=payload.captions, stubbed=True)

    next_captions: list[Caption] = []
    for i, cap in enumerate(payload.captions):
        if i in edits:
            next_captions.append(
                Caption(
                    text=edits[i],
                    start=cap.start,
                    end=cap.end,
                    style=cap.style,
                )
            )
        else:
            next_captions.append(cap)

    return RestyleCaptionsResponse(captions=next_captions, stubbed=False)
