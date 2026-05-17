import uuid

import structlog
from fastapi import APIRouter, Depends
from pydantic import BaseModel

from app.core.generation import generate_music_bytes
from app.core.llm import LLMProvider, provider_from_header
from app.core.registry import AssetRecord, register_asset
from app.core.storage import storage

log = structlog.get_logger()
router = APIRouter(prefix="/generate/sfx", tags=["generate"])


class SfxGenRequest(BaseModel):
    prompt: str
    duration_seconds: float = 1.5
    asset_id_prefix: str = "gen-sfx"
    project_id: str | None = None


class SfxGenResponse(BaseModel):
    asset_id: str
    filename: str
    signed_url: str
    s3_key: str
    prompt: str
    duration_seconds: float
    kind: str = "audio"


@router.post("", response_model=SfxGenResponse)
async def generate_sfx(
    request: SfxGenRequest,
    provider: LLMProvider = Depends(provider_from_header),
) -> SfxGenResponse:
    duration = min(request.duration_seconds, 3.0)
    rewritten_prompt = f"short sound effect, no melody: {request.prompt}"

    log.info(
        "frameos.generate.sfx.start",
        prompt=request.prompt[:80],
        duration=duration,
        provider=provider.name,
    )

    if provider.name == "gemini":
        log.warning(
            "frameos.generate.sfx.gemini_unsupported_falling_back",
            prompt=request.prompt[:80],
        )

    body = await generate_music_bytes(
        rewritten_prompt,
        duration_seconds=duration,
    )

    asset_id = f"{request.asset_id_prefix}-{uuid.uuid4()}"
    filename = f"{asset_id}.wav"
    s3_key = f"assets/{asset_id}.wav"

    await storage.ensure_bucket()
    await storage.put_object(s3_key, body, content_type="audio/wav")

    record = AssetRecord(
        asset_id=asset_id,
        filename=filename,
        s3_key=s3_key,
        size_bytes=len(body),
        content_type="audio/wav",
        duration_seconds=duration,
        kind="audio",
        project_id=request.project_id,
    )
    register_asset(record)

    signed_url = await storage.presigned_url(s3_key, expires=3600)
    log.info("frameos.generate.sfx.done", asset_id=asset_id, size_bytes=len(body))

    return SfxGenResponse(
        asset_id=asset_id,
        filename=filename,
        signed_url=signed_url,
        s3_key=s3_key,
        prompt=request.prompt,
        duration_seconds=duration,
    )
