import uuid

import structlog
from fastapi import APIRouter, Depends
from pydantic import BaseModel

from app.core.generation import generate_music_bytes
from app.core.llm import LLMProvider, provider_from_header
from app.core.registry import AssetRecord, register_asset
from app.core.storage import storage

log = structlog.get_logger()
router = APIRouter(prefix="/generate/music", tags=["generate"])


class MusicGenRequest(BaseModel):
    prompt: str
    duration_seconds: float = 10.0
    asset_id_prefix: str = "gen-mus"
    project_id: str | None = None


class MusicGenResponse(BaseModel):
    asset_id: str
    filename: str
    signed_url: str
    s3_key: str
    prompt: str
    duration_seconds: float
    kind: str = "audio"


@router.post("", response_model=MusicGenResponse)
async def generate_music(
    request: MusicGenRequest,
    provider: LLMProvider = Depends(provider_from_header),
) -> MusicGenResponse:
    log.info(
        "frameos.generate.music.start",
        prompt=request.prompt[:80],
        duration=request.duration_seconds,
        provider=provider.name,
    )

    if provider.name == "gemini":
        log.warning(
            "frameos.generate.music.gemini_unsupported_falling_back",
            prompt=request.prompt[:80],
        )

    body = await generate_music_bytes(
        request.prompt,
        duration_seconds=request.duration_seconds,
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
        duration_seconds=request.duration_seconds,
        kind="audio",
        project_id=request.project_id,
    )
    register_asset(record)

    signed_url = await storage.presigned_url(s3_key, expires=3600)
    log.info("frameos.generate.music.done", asset_id=asset_id, size_bytes=len(body))

    return MusicGenResponse(
        asset_id=asset_id,
        filename=filename,
        signed_url=signed_url,
        s3_key=s3_key,
        prompt=request.prompt,
        duration_seconds=request.duration_seconds,
    )
