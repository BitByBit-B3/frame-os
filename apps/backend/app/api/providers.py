import asyncio

from fastapi import APIRouter
from pydantic import BaseModel

from app.core.llm.factory import get_provider
from app.core.settings import settings

router = APIRouter(prefix="/providers", tags=["providers"])


class ProviderModels(BaseModel):
    text: str
    embed: str
    vision: str


class ProviderStatus(BaseModel):
    name: str
    available: bool
    supports_video: bool
    default_models: ProviderModels


class ProvidersResponse(BaseModel):
    default: str
    providers: list[ProviderStatus]


_PROVIDER_DEFAULTS: dict[str, ProviderModels] = {
    "gemini": ProviderModels(
        text="gemini-2.5-flash",
        embed="text-embedding-004",
        vision="gemini-2.5-pro",
    ),
    "local": ProviderModels(
        text=settings.ollama_text_model,
        embed=settings.ollama_embed_model,
        vision=settings.ollama_multimodal_model,
    ),
}


@router.get("", response_model=ProvidersResponse)
async def list_providers() -> ProvidersResponse:
    names = ["gemini", "local"]
    providers = [get_provider(n) for n in names]  # type: ignore[arg-type]
    healths = await asyncio.gather(*(p.is_healthy() for p in providers))
    return ProvidersResponse(
        default=settings.default_llm_provider,
        providers=[
            ProviderStatus(
                name=p.name,
                available=bool(healthy),
                supports_video=p.supports_video,
                default_models=_PROVIDER_DEFAULTS[p.name],
            )
            for p, healthy in zip(providers, healths, strict=True)
        ],
    )
