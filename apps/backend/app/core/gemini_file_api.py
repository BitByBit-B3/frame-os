from google import genai
from google.genai.types import File

from app.core.settings import settings

_client: genai.Client | None = None


def _get_client() -> genai.Client:
    global _client
    if _client is None:
        _client = genai.Client(api_key=settings.gemini_api_key)
    return _client


async def upload(path: str, mime_type: str = "video/mp4") -> File:
    client = _get_client()
    return await client.aio.files.upload(file=path, config={"mime_type": mime_type})


async def get(name: str) -> File:
    client = _get_client()
    return await client.aio.files.get(name=name)
