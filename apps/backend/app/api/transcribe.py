import tempfile
from pathlib import Path

import structlog
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel

from app.core import whisper
from app.core.registry import get_asset
from app.core.storage import storage

log = structlog.get_logger()
router = APIRouter(prefix="/transcribe", tags=["transcribe"])


class TranscribeRequest(BaseModel):
    asset_id: str


class WordOut(BaseModel):
    text: str
    start: float
    end: float


class TranscribeResponse(BaseModel):
    asset_id: str
    words: list[WordOut]
    language: str
    duration: float


@router.post("", response_model=TranscribeResponse)
async def transcribe_asset(request: TranscribeRequest) -> TranscribeResponse:
    record = get_asset(request.asset_id)
    if record is None:
        raise HTTPException(404, f"asset {request.asset_id} not found")

    log.info("frameos.transcribe.starting", asset_id=request.asset_id)
    body = await storage.get_object(record.s3_key)
    suffix = Path(record.filename).suffix or ".mp4"
    with tempfile.NamedTemporaryFile(suffix=suffix, delete=False) as tmp:
        tmp.write(body)
        tmp_path = tmp.name

    result = await whisper.transcribe(tmp_path)
    log.info(
        "frameos.transcribe.done",
        asset_id=request.asset_id,
        words=len(result.words),
        language=result.language,
    )

    return TranscribeResponse(
        asset_id=request.asset_id,
        words=[WordOut(text=w.text, start=w.start, end=w.end) for w in result.words],
        language=result.language,
        duration=result.duration,
    )
