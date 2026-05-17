import uuid

import structlog
from fastapi import APIRouter, Depends
from pydantic import BaseModel

from app.core import gemini_gen
from app.core.generation import generate_image_bytes
from app.core.llm import LLMProvider, provider_from_header
from app.core.registry import AssetRecord, register_asset
from app.core.settings import is_real_gemini_key
from app.core.storage import storage

log = structlog.get_logger()
router = APIRouter(prefix="/generate/image", tags=["generate"])


class ImageGenRequest(BaseModel):
    prompt: str
    width: int = 1024
    height: int = 1024
    num_inference_steps: int = 1
    asset_id_prefix: str = "gen-img"
    project_id: str | None = None


class ImageGenResponse(BaseModel):
    asset_id: str
    filename: str
    signed_url: str
    s3_key: str
    prompt: str
    width: int
    height: int
    duration_seconds: float | None = None
    kind: str = "image"


@router.post("", response_model=ImageGenResponse)
async def generate_image(
    request: ImageGenRequest,
    provider: LLMProvider = Depends(provider_from_header),
) -> ImageGenResponse:
    log.info(
        "frameos.generate.image.start",
        prompt=request.prompt[:80],
        width=request.width,
        height=request.height,
        provider=provider.name,
    )

    body: bytes
    if provider.name == "gemini" and is_real_gemini_key():
        try:
            body = await gemini_gen.imagen_generate(
                request.prompt,
                request.width,
                request.height,
            )
        except Exception as exc:  # noqa: BLE001
            log.warning(
                "frameos.generate.image.gemini_failed_falling_back",
                error=str(exc),
                prompt=request.prompt[:80],
            )
            body = await generate_image_bytes(
                request.prompt,
                width=request.width,
                height=request.height,
                steps=request.num_inference_steps,
            )
    else:
        body = await generate_image_bytes(
            request.prompt,
            width=request.width,
            height=request.height,
            steps=request.num_inference_steps,
        )

    asset_id = f"{request.asset_id_prefix}-{uuid.uuid4()}"
    filename = f"{asset_id}.png"
    s3_key = f"assets/{asset_id}.png"

    await storage.ensure_bucket()
    await storage.put_object(s3_key, body, content_type="image/png")

    record = AssetRecord(
        asset_id=asset_id,
        filename=filename,
        s3_key=s3_key,
        size_bytes=len(body),
        content_type="image/png",
        kind="image",
        project_id=request.project_id,
    )
    register_asset(record)

    signed_url = await storage.presigned_url(s3_key, expires=3600)
    log.info("frameos.generate.image.done", asset_id=asset_id, size_bytes=len(body))

    return ImageGenResponse(
        asset_id=asset_id,
        filename=filename,
        signed_url=signed_url,
        s3_key=s3_key,
        prompt=request.prompt,
        width=request.width,
        height=request.height,
    )
