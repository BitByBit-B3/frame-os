import json
from collections.abc import AsyncIterator
from typing import Literal

from fastapi import APIRouter, Depends
from fastapi.responses import StreamingResponse
from pydantic import BaseModel

from app.core.llm.base import ChatMessage, LLMProvider
from app.core.llm.factory import provider_from_header

router = APIRouter(prefix="/chat", tags=["chat"])


class IncomingMessage(BaseModel):
    role: Literal["system", "user", "assistant"]
    content: str


class ChatRequest(BaseModel):
    messages: list[IncomingMessage]
    project_id: str | None = None
    asset_id: str | None = None


async def _sse_stream(
    messages: list[ChatMessage],
    provider: LLMProvider,
) -> AsyncIterator[str]:
    yield f"event: provider\ndata: {json.dumps({'name': provider.name})}\n\n"
    async for chunk in provider.chat(messages, stream=True):
        if chunk.delta:
            yield f"data: {json.dumps({'type': 'text-delta', 'delta': chunk.delta})}\n\n"
        if chunk.done:
            yield f"data: {json.dumps({'type': 'done'})}\n\n"
            return


@router.post("")
async def chat(
    request: ChatRequest,
    provider: LLMProvider = Depends(provider_from_header),
) -> StreamingResponse:
    typed = [ChatMessage(role=m.role, content=m.content) for m in request.messages]
    return StreamingResponse(
        _sse_stream(typed, provider),
        media_type="text/event-stream",
        headers={"X-Accel-Buffering": "no", "Cache-Control": "no-cache"},
    )
