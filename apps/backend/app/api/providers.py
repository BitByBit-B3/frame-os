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


async def _check(name: str) -> ProviderStatus:
    defaults = _PROVIDER_DEFAULTS[name]
    supports_video = name == "gemini"
    try:
        provider = get_provider(name)  # type: ignore[arg-type]
    except Exception:  # noqa: BLE001
        return ProviderStatus(
            name=name,
            available=False,
            supports_video=supports_video,
            default_models=defaults,
        )
    try:
        available = bool(await provider.is_healthy())
    except Exception:  # noqa: BLE001
        available = False
    return ProviderStatus(
        name=name,
        available=available,
        supports_video=provider.supports_video,
        default_models=defaults,
    )


@router.get("", response_model=ProvidersResponse)
async def list_providers() -> ProvidersResponse:
    statuses = await asyncio.gather(_check("gemini"), _check("local"))
    return ProvidersResponse(
        default=settings.default_llm_provider,
        providers=list(statuses),
    )
