from fastapi import Header, HTTPException, status

from app.core.llm.base import LLMProvider, ProviderName
from app.core.llm.gemini import GeminiProvider
from app.core.llm.ollama import OllamaProvider
from app.core.settings import settings


def get_provider(name: ProviderName | None = None) -> LLMProvider:
    resolved = name or settings.default_llm_provider
    if resolved == "gemini":
        return GeminiProvider()
    if resolved == "local":
        return OllamaProvider()
    raise HTTPException(
        status_code=status.HTTP_400_BAD_REQUEST,
        detail=f"unknown LLM provider: {resolved}",
    )


async def provider_from_header(
    x_llm_provider: str | None = Header(default=None, alias="X-LLM-Provider"),
) -> LLMProvider:
    if x_llm_provider and x_llm_provider not in ("gemini", "local"):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"X-LLM-Provider must be 'gemini' or 'local', got '{x_llm_provider}'",
        )
    return get_provider(x_llm_provider)  # type: ignore[arg-type]
