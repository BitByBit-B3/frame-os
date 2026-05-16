from collections.abc import AsyncIterator

from google import genai
from google.genai import types

from app.core.llm.base import ChatChunk, ChatMessage, EmbedResult
from app.core.settings import settings


class GeminiProvider:
    name = "gemini"
    supports_video = True

    DEFAULT_TEXT_MODEL = "gemini-2.5-flash"
    DEFAULT_VISION_MODEL = "gemini-2.5-pro"
    DEFAULT_EMBED_MODEL = "text-embedding-004"

    def __init__(self, api_key: str | None = None) -> None:
        self._client = genai.Client(api_key=api_key or settings.gemini_api_key)

    async def chat(
        self,
        messages: list[ChatMessage],
        model: str | None = None,
        stream: bool = True,
    ) -> AsyncIterator[ChatChunk]:
        contents: list[types.Content] = []
        for m in messages:
            role = "model" if m.role == "assistant" else m.role
            parts: list[types.Part] = [types.Part(text=m.content)]
            contents.append(types.Content(role=role, parts=parts))

        if stream:
            async for chunk in await self._client.aio.models.generate_content_stream(
                model=model or self.DEFAULT_TEXT_MODEL,
                contents=contents,
            ):
                yield ChatChunk(delta=chunk.text or "", done=False)
            yield ChatChunk(delta="", done=True)
        else:
            response = await self._client.aio.models.generate_content(
                model=model or self.DEFAULT_TEXT_MODEL,
                contents=contents,
            )
            yield ChatChunk(delta=response.text or "", done=True)

    async def embed(self, text: str, model: str | None = None) -> EmbedResult:
        result = await self._client.aio.models.embed_content(
            model=model or self.DEFAULT_EMBED_MODEL,
            contents=text,
        )
        vector = list(result.embeddings[0].values) if result.embeddings else []
        return EmbedResult(vector=vector, dim=len(vector))

    async def describe_image(
        self,
        image_bytes: bytes,
        prompt: str,
        model: str | None = None,
    ) -> str:
        image_part = types.Part.from_bytes(data=image_bytes, mime_type="image/jpeg")
        response = await self._client.aio.models.generate_content(
            model=model or self.DEFAULT_VISION_MODEL,
            contents=[prompt, image_part],
        )
        return response.text or ""

    async def is_healthy(self) -> bool:
        if not settings.gemini_api_key:
            return False
        try:
            async for _ in await self._client.aio.models.list():
                return True
            return True
        except Exception:  # noqa: BLE001
            return False
