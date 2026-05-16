import base64
from pathlib import Path

import ollama
import structlog

from app.core import gemini_gen
from app.core.settings import is_real_gemini_key, settings

log = structlog.get_logger()


_text_client: ollama.AsyncClient | None = None
_vision_client: ollama.AsyncClient | None = None

DEFAULT_PROMPT = (
    "Describe this video frame in one or two sentences. Focus on what is visually "
    "happening, who or what is in the frame, and any notable text. Be concrete."
)


def _text() -> ollama.AsyncClient:
    global _text_client
    if _text_client is None:
        _text_client = ollama.AsyncClient(host=settings.ollama_url)
    return _text_client


def _vision() -> ollama.AsyncClient:
    global _vision_client
    if _vision_client is None:
        _vision_client = ollama.AsyncClient(host=settings.ollama_url)
    return _vision_client


async def embed_text(text: str) -> list[float]:
    result = await _text().embeddings(
        model=settings.ollama_embed_model,
        prompt=text,
    )
    return list(result.get("embedding", []))


async def describe_frame(
    image_path: str,
    prompt: str | None = None,
    provider_name: str = "local",
) -> str:
    image_bytes = Path(image_path).read_bytes()
    effective_prompt = prompt or DEFAULT_PROMPT
    if provider_name == "gemini" and is_real_gemini_key():
        try:
            return await gemini_gen.gemini_describe_image(
                image_bytes,
                "image/jpeg",
                effective_prompt,
            )
        except Exception as exc:  # noqa: BLE001
            log.warning(
                "frameos.describe_frame.gemini_failed_falling_back",
                error=str(exc),
            )
    b64 = base64.b64encode(image_bytes).decode("ascii")
    response = await _vision().chat(
        model=settings.ollama_multimodal_model,
        messages=[
            {
                "role": "user",
                "content": effective_prompt,
                "images": [b64],
            }
        ],
    )
    return str(response.get("message", {}).get("content", "")).strip()
