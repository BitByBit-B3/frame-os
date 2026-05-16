import tempfile
import uuid
from pathlib import Path

import structlog
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from qdrant_client import AsyncQdrantClient
from qdrant_client.http.models import PointStruct

from app.core import embeddings, frames, whisper
from app.core.qdrant import ensure_collection, get_qdrant
from app.core.registry import AssetRecord, get_asset
from app.core.storage import storage

log = structlog.get_logger()
router = APIRouter(prefix="/index", tags=["index"])


class IndexRequest(BaseModel):
    asset_id: str
    frame_interval_seconds: float = 5.0
    include_frames: bool = False
    project_id: str | None = None
    provider: str = "local"


class IndexedItem(BaseModel):
    kind: str
    timestamp: float
    text: str


class IndexResponse(BaseModel):
    asset_id: str
    frames_indexed: int
    transcript_segments_indexed: int
    duration_seconds: float
    sample: list[IndexedItem]


def _segment_transcript(
    words: list[whisper.Word], chunk_seconds: float = 6.0
) -> list[tuple[float, float, str]]:
    if not words:
        return []
    chunks: list[tuple[float, float, str]] = []
    current_start = words[0].start
    current_end = words[0].end
    current_text: list[str] = [words[0].text]
    for w in words[1:]:
        if w.end - current_start > chunk_seconds:
            chunks.append((current_start, current_end, " ".join(current_text)))
            current_start = w.start
            current_text = [w.text]
        else:
            current_text.append(w.text)
        current_end = w.end
    if current_text:
        chunks.append((current_start, current_end, " ".join(current_text)))
    return chunks


@router.post("", response_model=IndexResponse)
async def index_asset(request: IndexRequest) -> IndexResponse:
    record = get_asset(request.asset_id)
    if record is None:
        raise HTTPException(404, f"asset {request.asset_id} not found")

    project_id = request.project_id or record.project_id

    log.info(
        "frameos.index.starting",
        asset_id=request.asset_id,
        kind=record.kind,
        project_id=project_id,
    )

    qdrant = get_qdrant()
    await ensure_collection(qdrant)

    if record.kind == "image":
        return await _index_image(record, request, qdrant, project_id)
    if record.kind == "audio":
        return await _index_audio(record, request, qdrant, project_id)
    return await _index_video(record, request, qdrant, project_id)


async def _index_video(
    record: AssetRecord,
    request: IndexRequest,
    qdrant: AsyncQdrantClient,
    project_id: str | None,
) -> IndexResponse:
    source_bytes = await storage.get_object(record.s3_key)
    suffix = Path(record.filename).suffix or ".mp4"
    with tempfile.NamedTemporaryFile(suffix=suffix, delete=False) as tmp:
        tmp.write(source_bytes)
        source_path = tmp.name

    transcription = await whisper.transcribe(source_path)
    segments = _segment_transcript(transcription.words)
    log.info(
        "frameos.index.transcript_segmented",
        words=len(transcription.words),
        segments=len(segments),
    )

    points: list[PointStruct] = []
    sample: list[IndexedItem] = []

    if request.include_frames:
        frame_pairs = await frames.async_extract_frames(
            source_path, interval_seconds=request.frame_interval_seconds
        )
        log.info("frameos.index.frames_extracted", count=len(frame_pairs))
        for timestamp, frame_path in frame_pairs:
            try:
                description = await embeddings.describe_frame(
                    frame_path, provider_name=request.provider
                )
            except Exception as exc:  # noqa: BLE001
                log.warning("frameos.index.describe_failed", t=timestamp, error=str(exc))
                continue
            try:
                vector = await embeddings.embed_text(description)
            except Exception as exc:  # noqa: BLE001
                log.warning("frameos.index.embed_failed", t=timestamp, error=str(exc))
                continue
            if not vector:
                continue
            points.append(
                PointStruct(
                    id=str(uuid.uuid4()),
                    vector=vector,
                    payload={
                        "asset_id": request.asset_id,
                        "project_id": project_id,
                        "timestamp": float(timestamp),
                        "kind": "frame",
                        "text": description,
                    },
                )
            )
            if len(sample) < 5:
                sample.append(IndexedItem(kind="frame", timestamp=timestamp, text=description))

    for start, end, text in segments:
        try:
            vector = await embeddings.embed_text(text)
        except Exception as exc:  # noqa: BLE001
            log.warning("frameos.index.transcript_embed_failed", t=start, error=str(exc))
            continue
        if not vector:
            continue
        points.append(
            PointStruct(
                id=str(uuid.uuid4()),
                vector=vector,
                payload={
                    "asset_id": request.asset_id,
                    "project_id": project_id,
                    "timestamp": float(start),
                    "end": float(end),
                    "kind": "transcript",
                    "text": text,
                },
            )
        )
        if len([s for s in sample if s.kind == "transcript"]) < 5:
            sample.append(IndexedItem(kind="transcript", timestamp=start, text=text))

    if points:
        await qdrant.upsert(collection_name="frameos", points=points, wait=True)

    log.info(
        "frameos.index.done",
        asset_id=request.asset_id,
        project_id=project_id,
        points=len(points),
    )

    frame_count = sum(1 for p in points if p.payload and p.payload.get("kind") == "frame")
    transcript_count = sum(1 for p in points if p.payload and p.payload.get("kind") == "transcript")

    return IndexResponse(
        asset_id=request.asset_id,
        frames_indexed=frame_count,
        transcript_segments_indexed=transcript_count,
        duration_seconds=transcription.duration,
        sample=sample,
    )


async def _index_image(
    record: AssetRecord,
    request: IndexRequest,
    qdrant: AsyncQdrantClient,
    project_id: str | None,
) -> IndexResponse:
    source_bytes = await storage.get_object(record.s3_key)
    suffix = Path(record.filename).suffix or ".jpg"
    with tempfile.NamedTemporaryFile(suffix=suffix, delete=False) as tmp:
        tmp.write(source_bytes)
        image_path = tmp.name

    points: list[PointStruct] = []
    sample: list[IndexedItem] = []
    description = ""
    try:
        description = await embeddings.describe_frame(
            image_path, provider_name=request.provider
        )
    except Exception as exc:  # noqa: BLE001
        log.warning(
            "frameos.index.image_describe_failed", asset_id=request.asset_id, error=str(exc)
        )

    if description:
        try:
            vector = await embeddings.embed_text(description)
        except Exception as exc:  # noqa: BLE001
            log.warning(
                "frameos.index.image_embed_failed", asset_id=request.asset_id, error=str(exc)
            )
            vector = []
        if vector:
            points.append(
                PointStruct(
                    id=str(uuid.uuid4()),
                    vector=vector,
                    payload={
                        "asset_id": request.asset_id,
                        "project_id": project_id,
                        "timestamp": 0.0,
                        "kind": "frame",
                        "text": description,
                    },
                )
            )
            sample.append(IndexedItem(kind="frame", timestamp=0.0, text=description))

    if points:
        await qdrant.upsert(collection_name="frameos", points=points, wait=True)

    log.info(
        "frameos.index.done",
        asset_id=request.asset_id,
        project_id=project_id,
        kind="image",
        points=len(points),
    )

    return IndexResponse(
        asset_id=request.asset_id,
        frames_indexed=len(points),
        transcript_segments_indexed=0,
        duration_seconds=0.0,
        sample=sample,
    )


async def _index_audio(
    record: AssetRecord,
    request: IndexRequest,
    qdrant: AsyncQdrantClient,
    project_id: str | None,
) -> IndexResponse:
    source_bytes = await storage.get_object(record.s3_key)
    suffix = Path(record.filename).suffix or ".mp3"
    with tempfile.NamedTemporaryFile(suffix=suffix, delete=False) as tmp:
        tmp.write(source_bytes)
        source_path = tmp.name

    transcription = await whisper.transcribe(source_path)
    segments = _segment_transcript(transcription.words)
    log.info(
        "frameos.index.audio_transcript_segmented",
        words=len(transcription.words),
        segments=len(segments),
    )

    points: list[PointStruct] = []
    sample: list[IndexedItem] = []

    for start, end, text in segments:
        try:
            vector = await embeddings.embed_text(text)
        except Exception as exc:  # noqa: BLE001
            log.warning("frameos.index.audio_embed_failed", t=start, error=str(exc))
            continue
        if not vector:
            continue
        points.append(
            PointStruct(
                id=str(uuid.uuid4()),
                vector=vector,
                payload={
                    "asset_id": request.asset_id,
                    "project_id": project_id,
                    "timestamp": float(start),
                    "end": float(end),
                    "kind": "transcript",
                    "text": text,
                },
            )
        )
        if len(sample) < 5:
            sample.append(IndexedItem(kind="transcript", timestamp=start, text=text))

    if points:
        await qdrant.upsert(collection_name="frameos", points=points, wait=True)

    log.info(
        "frameos.index.done",
        asset_id=request.asset_id,
        project_id=project_id,
        kind="audio",
        points=len(points),
    )

    return IndexResponse(
        asset_id=request.asset_id,
        frames_indexed=0,
        transcript_segments_indexed=len(points),
        duration_seconds=transcription.duration,
        sample=sample,
    )
