import tempfile
import uuid
from pathlib import Path

import structlog
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel

from app.core import ffmpeg as ffmpeg_helper
from app.core.registry import get_asset
from app.core.storage import storage
from app.models.timeline import Timeline

log = structlog.get_logger()
router = APIRouter(prefix="/export", tags=["export"])


_ASPECT_TO_DIMS = {
    "16:9": (1280, 720),
    "9:16": (720, 1280),
    "1:1": (1080, 1080),
}


class ExportRequest(BaseModel):
    asset_id: str
    timeline: Timeline


class ExportResponse(BaseModel):
    output_key: str
    signed_url: str
    duration_seconds: float
    clip_count: int


@router.post("", response_model=ExportResponse)
async def export_timeline(request: ExportRequest) -> ExportResponse:
    record = get_asset(request.asset_id)
    if record is None:
        raise HTTPException(404, f"asset {request.asset_id} not found")

    video_clips: list[tuple[float, float]] = []
    for track in request.timeline.tracks:
        if track.kind != "video":
            continue
        for clip in track.clips:
            video_clips.append((float(clip.in_seconds), float(clip.out_seconds)))

    if not video_clips:
        raise HTTPException(400, "timeline has no video clips to export")

    aspect = request.timeline.metadata.target_aspect or "16:9"
    width, height = _ASPECT_TO_DIMS.get(aspect, (1280, 720))

    log.info(
        "frameos.export.starting",
        asset_id=request.asset_id,
        clips=len(video_clips),
        aspect=aspect,
    )

    source_bytes = await storage.get_object(record.s3_key)
    suffix = Path(record.filename).suffix or ".mp4"

    with tempfile.NamedTemporaryFile(suffix=suffix, delete=False) as src_tmp:
        src_tmp.write(source_bytes)
        src_path = src_tmp.name

    out_id = str(uuid.uuid4())
    out_path = str(Path(tempfile.gettempdir()) / f"frameos-out-{out_id}.mp4")

    await ffmpeg_helper.async_trim_and_concat(
        src_path, video_clips, out_path, width=width, height=height
    )

    output_key = f"exports/{out_id}.mp4"
    with open(out_path, "rb") as f:
        body = f.read()
    await storage.put_object(output_key, body, content_type="video/mp4")
    signed_url = await storage.presigned_url(output_key, expires=3600)

    log.info(
        "frameos.export.done",
        asset_id=request.asset_id,
        output_key=output_key,
        size_bytes=len(body),
    )

    return ExportResponse(
        output_key=output_key,
        signed_url=signed_url,
        duration_seconds=request.timeline.duration,
        clip_count=len(video_clips),
    )
