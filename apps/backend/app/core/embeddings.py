import base64
from pathlib import Path

import ollama

from app.core.settings import settings


_text_client: ollama.AsyncClient | None = None
_vision_client: ollama.AsyncClient | None = None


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


async def describe_frame(image_path: str, prompt: str | None = None) -> str:
    image_bytes = Path(image_path).read_bytes()
    b64 = base64.b64encode(image_bytes).decode("ascii")
    response = await _vision().chat(
        model=settings.ollama_multimodal_model,
        messages=[
            {
                "role": "user",
                "content": prompt
                or "Describe this video frame in one or two sentences. Focus on what is visually happening, who or what is in the frame, and any notable text. Be concrete.",
                "images": [b64],
            }
        ],
    )
    return str(response.get("message", {}).get("content", "")).strip()
