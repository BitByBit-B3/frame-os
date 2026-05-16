import base64
from collections.abc import AsyncIterator

import ollama

from app.core.llm.base import ChatChunk, ChatMessage, EmbedResult
from app.core.settings import settings


class OllamaProvider:
    name = "local"
    supports_video = False

    def __init__(self, url: str | None = None) -> None:
        self._client = ollama.AsyncClient(host=url or settings.ollama_url)

    async def chat(
        self,
        messages: list[ChatMessage],
        model: str | None = None,
        stream: bool = True,
    ) -> AsyncIterator[ChatChunk]:
        ollama_messages: list[dict[str, object]] = []
        for m in messages:
            entry: dict[str, object] = {"role": m.role, "content": m.content}
            if m.images:
                entry["images"] = m.images
            ollama_messages.append(entry)

        async for chunk in await self._client.chat(
            model=model or settings.ollama_text_model,
            messages=ollama_messages,
            stream=stream,
        ):
            message = chunk.get("message") or {}
            yield ChatChunk(
                delta=str(message.get("content", "")),
                done=bool(chunk.get("done", False)),
            )

    async def embed(self, text: str, model: str | None = None) -> EmbedResult:
        result = await self._client.embeddings(
            model=model or settings.ollama_embed_model,
            prompt=text,
        )
        vector = list(result.get("embedding", []))
        return EmbedResult(vector=vector, dim=len(vector))

    async def describe_image(
        self,
        image_bytes: bytes,
        prompt: str,
        model: str | None = None,
    ) -> str:
        b64 = base64.b64encode(image_bytes).decode("ascii")
        response = await self._client.chat(
            model=model or settings.ollama_multimodal_model,
            messages=[{"role": "user", "content": prompt, "images": [b64]}],
        )
        return str(response.get("message", {}).get("content", ""))

    async def is_healthy(self) -> bool:
        try:
            await self._client.list()
        except Exception:  # noqa: BLE001
            return False
        return True
