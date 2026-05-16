import tempfile
import uuid
from pathlib import Path
from typing import Any

import structlog
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel

from app.core import ffmpeg as ffmpeg_helper
from app.core.registry import AssetRecord, get_asset, persist_asset, register_asset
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
    project_id: str | None = None


class ExportResponse(BaseModel):
    output_key: str
    signed_url: str
    duration_seconds: float
    clip_count: int
    caption_count: int
    export_asset_id: str | None = None
    project_id: str | None = None


@router.post("", response_model=ExportResponse)
async def export_timeline(request: ExportRequest) -> ExportResponse:
    record = get_asset(request.asset_id)
    if record is None:
        raise HTTPException(404, f"asset {request.asset_id} not found")

    video_clips: list[dict[str, Any]] = []
    for track in request.timeline.tracks:
        if track.kind != "video":
            continue
        for clip in track.clips:
            video_clips.append(
                {
                    "in_seconds": float(clip.in_seconds),
                    "out_seconds": float(clip.out_seconds),
                    "speed": float(clip.speed) if clip.speed else 1.0,
                    "opacity": float(clip.opacity) if clip.opacity is not None else 1.0,
                    "volume": float(clip.volume) if clip.volume is not None else 1.0,
                    "color": clip.color.model_dump() if clip.color else None,
                    "transition_in": clip.transition_in,
                    "transition_out": clip.transition_out,
                }
            )

    if not video_clips:
        raise HTTPException(400, "timeline has no video clips to export")

    burn_captions: list[tuple[float, float, str]] = []
    caption_styles: list[str] = []
    for track in request.timeline.tracks:
        if track.kind != "captions":
            continue
        for cap in track.captions:
            burn_captions.append((float(cap.start), float(cap.end), cap.text))
            caption_styles.append(cap.style)
    paired = sorted(
        zip(burn_captions, caption_styles, strict=True), key=lambda x: x[0][0]
    )
    if paired:
        burn_captions = [p[0] for p in paired]
        caption_styles = [p[1] for p in paired]

    aspect = request.timeline.metadata.target_aspect or "16:9"
    width, height = _ASPECT_TO_DIMS.get(aspect, (1280, 720))

    log.info(
        "frameos.export.starting",
        asset_id=request.asset_id,
        clips=len(video_clips),
        captions=len(burn_captions),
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
        src_path,
        video_clips,
        out_path,
        width=width,
        height=height,
        captions=burn_captions or None,
        caption_styles=caption_styles or None,
    )

    output_key = f"exports/{out_id}.mp4"
    with open(out_path, "rb") as f:
        body = f.read()
    await storage.put_object(output_key, body, content_type="video/mp4")
    signed_url = await storage.presigned_url(output_key, expires=3600)

    project_id = request.project_id or record.project_id
    export_record = AssetRecord(
        asset_id=out_id,
        filename=f"export-{out_id}.mp4",
        s3_key=output_key,
        size_bytes=len(body),
        content_type="video/mp4",
        kind="video",
        duration_seconds=request.timeline.duration,
        project_id=project_id,
    )
    register_asset(export_record)
    try:
        await persist_asset(export_record)
    except Exception as exc:  # noqa: BLE001
        log.warning(
            "frameos.export.persist_failed",
            asset_id=out_id,
            error=str(exc),
        )

    log.info(
        "frameos.export.done",
        asset_id=request.asset_id,
        output_key=output_key,
        size_bytes=len(body),
        project_id=project_id,
    )

    return ExportResponse(
        output_key=output_key,
        signed_url=signed_url,
        duration_seconds=request.timeline.duration,
        clip_count=len(video_clips),
        caption_count=len(burn_captions),
        export_asset_id=out_id,
        project_id=project_id,
    )
