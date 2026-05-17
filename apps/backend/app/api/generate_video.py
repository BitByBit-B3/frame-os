import uuid

import httpx
import structlog
from fastapi import APIRouter, Depends
from pydantic import BaseModel

from app.core import gemini_gen
from app.core.generation import generate_video_bytes
from app.core.llm import LLMProvider, provider_from_header
from app.core.registry import AssetRecord, register_asset
from app.core.settings import is_real_gemini_key
from app.core.storage import storage

log = structlog.get_logger()
router = APIRouter(prefix="/generate/video", tags=["generate"])


class VideoGenRequest(BaseModel):
    prompt: str
    seed_image_url: str | None = None
    duration_seconds: float = 4.0
    num_frames: int = 14
    fps: int = 7
    asset_id_prefix: str = "gen-vid"
    project_id: str | None = None


class VideoGenResponse(BaseModel):
    asset_id: str
    filename: str
    signed_url: str
    s3_key: str
    prompt: str
    duration_seconds: float
    kind: str = "video"


async def _fetch_seed_image(url: str) -> bytes | None:
    try:
        async with httpx.AsyncClient(timeout=30.0) as client:
            response = await client.get(url)
            response.raise_for_status()
            return response.content
    except Exception as exc:  # noqa: BLE001
        log.warning("frameos.generate.video.seed_fetch_failed", url=url, error=str(exc))
        return None


@router.post("", response_model=VideoGenResponse)
async def generate_video(
    request: VideoGenRequest,
    provider: LLMProvider = Depends(provider_from_header),
) -> VideoGenResponse:
    log.info(
        "frameos.generate.video.start",
        prompt=request.prompt[:80],
        duration=request.duration_seconds,
        num_frames=request.num_frames,
        provider=provider.name,
    )

    body: bytes
    used_gemini = False
    if provider.name == "gemini" and is_real_gemini_key():
        try:
            body = await gemini_gen.veo_generate(request.prompt, request.duration_seconds)
            used_gemini = True
        except Exception as exc:  # noqa: BLE001
            log.warning(
                "frameos.generate.video.gemini_failed_falling_back",
                error=str(exc),
                prompt=request.prompt[:80],
            )

    if not used_gemini:
        seed_image_bytes: bytes | None = None
        if request.seed_image_url:
            seed_image_bytes = await _fetch_seed_image(request.seed_image_url)

        body = await generate_video_bytes(
            request.prompt,
            seed_image_bytes=seed_image_bytes,
            duration_seconds=request.duration_seconds,
            num_frames=request.num_frames,
            fps=request.fps,
        )

    asset_id = f"{request.asset_id_prefix}-{uuid.uuid4()}"
    filename = f"{asset_id}.mp4"
    s3_key = f"assets/{asset_id}.mp4"

    await storage.ensure_bucket()
    await storage.put_object(s3_key, body, content_type="video/mp4")

    record = AssetRecord(
        asset_id=asset_id,
        filename=filename,
        s3_key=s3_key,
        size_bytes=len(body),
        content_type="video/mp4",
        duration_seconds=request.duration_seconds,
        kind="video",
        project_id=request.project_id,
    )
    register_asset(record)

    signed_url = await storage.presigned_url(s3_key, expires=3600)
    log.info("frameos.generate.video.done", asset_id=asset_id, size_bytes=len(body))

    return VideoGenResponse(
        asset_id=asset_id,
        filename=filename,
        signed_url=signed_url,
        s3_key=s3_key,
        prompt=request.prompt,
        duration_seconds=request.duration_seconds,
    )
