import tempfile
import uuid
from pathlib import Path

import structlog
from fastapi import APIRouter, File, Form, HTTPException, Query, UploadFile
from fastapi.responses import StreamingResponse
from pydantic import BaseModel

from app.core import db, gemini_file_api
from app.core.image_processing import convert_heic_to_jpeg
from app.core.media_kind import MediaKind, detect_kind, is_heic
from app.core.registry import (
    AssetRecord,
    all_assets,
    get_asset,
    persist_asset,
    register_asset,
)
from app.core.settings import is_real_gemini_key
from app.core.storage import storage

log = structlog.get_logger()
router = APIRouter(prefix="/assets", tags=["assets"])


class AssetSummary(BaseModel):
    asset_id: str
    project_id: str | None
    filename: str
    size_bytes: int
    s3_key: str
    signed_url: str
    gemini_file_name: str | None
    duration_seconds: float | None
    content_type: str
    kind: MediaKind


async def _resolve_project_id(project_id: str | None) -> str | None:
    if project_id is None:
        return None
    cleaned = project_id.strip()
    if not cleaned:
        return None
    row = await db.fetch_one("SELECT id FROM projects WHERE id = ?", (cleaned,))
    if row is None:
        raise HTTPException(404, f"project {cleaned} not found")
    return cleaned


@router.post("", response_model=AssetSummary, status_code=201)
async def upload_asset(
    file: UploadFile = File(...),
    project_id_query: str | None = Query(default=None, alias="project_id"),
    project_id_form: str | None = Form(default=None, alias="project_id"),
) -> AssetSummary:
    if not file.filename:
        raise HTTPException(400, "missing filename")

    project_id = await _resolve_project_id(project_id_form or project_id_query)

    asset_id = str(uuid.uuid4())
    filename = file.filename
    content_type = file.content_type or "video/mp4"

    body = await file.read()
    if len(body) == 0:
        raise HTTPException(400, "empty upload body")

    if is_heic(filename, content_type):
        try:
            body = await convert_heic_to_jpeg(body)
            stem = Path(filename).stem or "image"
            filename = f"{stem}.jpg"
            content_type = "image/jpeg"
        except Exception as exc:  # noqa: BLE001
            log.warning(
                "frameos.assets.heic_convert_failed",
                filename=filename,
                error=str(exc),
            )

    kind = detect_kind(filename, content_type)
    extension = Path(filename).suffix.lstrip(".") or "mp4"
    s3_key = f"assets/{asset_id}.{extension}"

    await storage.ensure_bucket()
    await storage.put_object(s3_key, body, content_type=content_type)

    gemini_file_name: str | None = None
    if is_real_gemini_key() and kind == "video":
        with tempfile.NamedTemporaryFile(suffix=f".{extension}", delete=False) as tmp:
            tmp.write(body)
            tmp_path = tmp.name
        try:
            gemini_file = await gemini_file_api.upload(tmp_path, mime_type=content_type)
            gemini_file_name = gemini_file.name
        except Exception as exc:  # noqa: BLE001
            log.warning(
                "frameos.assets.gemini_upload_failed",
                asset_id=asset_id,
                error=str(exc),
            )

    record = AssetRecord(
        asset_id=asset_id,
        filename=filename,
        s3_key=s3_key,
        size_bytes=len(body),
        content_type=content_type,
        gemini_file_name=gemini_file_name,
        kind=kind,
        project_id=project_id,
    )
    register_asset(record)
    try:
        await persist_asset(record)
    except Exception as exc:  # noqa: BLE001
        log.warning(
            "frameos.assets.persist_failed",
            asset_id=asset_id,
            error=str(exc),
        )

    signed_url = await storage.presigned_url(s3_key, expires=3600)
    return _to_summary(record, signed_url)


@router.get("", response_model=list[AssetSummary])
async def list_assets(
    project_id: str | None = Query(default=None),
) -> list[AssetSummary]:
    records = all_assets()
    if project_id is not None:
        records = [r for r in records if r.project_id == project_id]
    summaries: list[AssetSummary] = []
    for record in records:
        signed_url = await storage.presigned_url(record.s3_key, expires=3600)
        summaries.append(_to_summary(record, signed_url))
    return summaries


@router.get("/{asset_id}", response_model=AssetSummary)
async def get_asset_summary(asset_id: str) -> AssetSummary:
    record = get_asset(asset_id)
    if record is None:
        raise HTTPException(404, f"asset {asset_id} not found")
    signed_url = await storage.presigned_url(record.s3_key, expires=3600)
    return _to_summary(record, signed_url)


@router.get("/{asset_id}/stream")
async def stream_asset(asset_id: str) -> StreamingResponse:
    record = get_asset(asset_id)
    if record is None:
        raise HTTPException(404, f"asset {asset_id} not found")
    body = await storage.get_object(record.s3_key)

    def iterator():
        chunk_size = 64 * 1024
        for start in range(0, len(body), chunk_size):
            yield body[start : start + chunk_size]

    return StreamingResponse(
        iterator(),
        media_type=record.content_type or "application/octet-stream",
        headers={
            "Accept-Ranges": "bytes",
            "Cache-Control": "public, max-age=3600",
        },
    )


def _to_summary(record: AssetRecord, signed_url: str) -> AssetSummary:
    return AssetSummary(
        asset_id=record.asset_id,
        project_id=record.project_id,
        filename=record.filename,
        size_bytes=record.size_bytes,
        s3_key=record.s3_key,
        signed_url=signed_url,
        gemini_file_name=record.gemini_file_name,
        duration_seconds=record.duration_seconds,
        content_type=record.content_type,
        kind=record.kind,
    )
