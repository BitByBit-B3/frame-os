import tempfile
from pathlib import Path

import structlog
from fastapi import APIRouter, Depends, HTTPException
from google import genai
from google.genai import types
from pydantic import BaseModel
from qdrant_client.http.models import FieldCondition, Filter, MatchValue

from app.core import ffmpeg as ffmpeg_helper
from app.core.llm import LLMProvider, provider_from_header
from app.core.prompts import ANALYSIS_PROMPT
from app.core.qdrant import get_qdrant
from app.core.registry import AssetRecord, get_asset
from app.core.settings import is_real_gemini_key, settings
from app.core.storage import storage
from app.models.analysis import Analysis, Chapter, ScoredSegment

log = structlog.get_logger()
router = APIRouter(prefix="/analysis", tags=["analysis"])


class AnalysisRequest(BaseModel):
    asset_id: str
    project_id: str | None = None


@router.post("", response_model=Analysis)
async def analyze(
    request: AnalysisRequest,
    provider: LLMProvider = Depends(provider_from_header),
) -> Analysis:
    return await _do_analyze(request, provider)


async def _do_analyze(request: AnalysisRequest, provider: LLMProvider) -> Analysis:
    record = get_asset(request.asset_id)
    if record is None:
        raise HTTPException(404, f"asset {request.asset_id} not found")

    if record.kind == "image":
        return await _image_analysis(request.asset_id, record)

    if (
        provider.name == "gemini"
        and is_real_gemini_key()
        and record.gemini_file_name
        and record.kind == "video"
    ):
        try:
            return await _gemini_analysis(request.asset_id, record.gemini_file_name)
        except Exception as exc:  # noqa: BLE001
            log.warning(
                "frameos.analysis.gemini_failed_falling_back_to_stub",
                asset_id=request.asset_id,
                error=str(exc),
            )

    log.info("frameos.analysis.stub_mode", asset_id=request.asset_id)
    return await _stub_analysis(request.asset_id, record.s3_key, record.filename)


async def _gemini_analysis(asset_id: str, gemini_file_name: str) -> Analysis:
    client = genai.Client(api_key=settings.gemini_api_key)
    gemini_file = await client.aio.files.get(name=gemini_file_name)

    log.info("frameos.analysis.gemini_starting", asset_id=asset_id)
    response = await client.aio.models.generate_content(
        model="gemini-2.5-pro",
        contents=[ANALYSIS_PROMPT, gemini_file],
        config=types.GenerateContentConfig(
            response_mime_type="application/json",
            response_schema=Analysis,
        ),
    )

    parsed = response.parsed
    if not isinstance(parsed, Analysis):
        raise RuntimeError("Gemini returned unparseable analysis")

    parsed.asset_id = asset_id
    log.info(
        "frameos.analysis.gemini_done",
        asset_id=asset_id,
        segments=len(parsed.segments),
    )
    return parsed


async def _image_analysis(asset_id: str, record: AssetRecord) -> Analysis:
    caption = await _fetch_image_caption(asset_id)
    duration = 3.0
    segment = ScoredSegment(
        start_seconds=0.0,
        end_seconds=duration,
        label=caption or "image",
        transcript_excerpt=caption or "(image, no transcript)",
        virality_score=50.0,
        b_roll_keywords=[],
    )
    return Analysis(
        asset_id=asset_id,
        duration_seconds=duration,
        transcript_index=caption or "",
        segments=[segment],
        chapters=[Chapter(start_seconds=0.0, title="image")],
        retention_curve=[1.0, 1.0, 1.0],
        heatmap=[0.0, 0.0, 0.0],
        music_mood="neutral",
        virality_score=50.0,
    )


async def _fetch_transcript_segments(asset_id: str) -> list[tuple[float, float, str]]:
    qdrant = get_qdrant()
    try:
        scroll = await qdrant.scroll(
            collection_name=settings.qdrant_collection,
            scroll_filter=Filter(
                must=[
                    FieldCondition(key="asset_id", match=MatchValue(value=asset_id)),
                    FieldCondition(key="kind", match=MatchValue(value="transcript")),
                ]
            ),
            limit=500,
            with_payload=True,
        )
        points, _ = scroll
    except Exception as exc:  # noqa: BLE001
        log.warning(
            "frameos.analysis.transcript_lookup_failed",
            asset_id=asset_id,
            error=str(exc),
        )
        return []

    rows: list[tuple[float, float, str]] = []
    for p in points:
        payload = p.payload or {}
        text = str(payload.get("text", "")).strip()
        if not text:
            continue
        start = float(payload.get("timestamp", 0.0) or 0.0)
        end = float(payload.get("end", start) or start)
        if end <= start:
            end = start + 0.5
        rows.append((start, end, text))
    rows.sort(key=lambda r: r[0])
    return rows


_STOP_WORDS = {
    "the", "and", "for", "with", "that", "this", "from", "have", "are", "you",
    "your", "but", "not", "was", "were", "they", "them", "their", "what",
    "when", "where", "which", "would", "could", "should", "about", "into",
    "just", "very", "much", "more", "some", "than", "then", "there", "been",
    "being", "had", "has", "all", "any", "can", "did", "does", "out", "our",
    "its", "his", "her", "him", "she", "who", "how", "why", "yes", "yeah",
}


def _keywords_from_text(text: str) -> list[str]:
    tokens = [t.lower().strip(".,!?\"'") for t in text.split()]
    filtered = [t for t in tokens if len(t) > 3 and t not in _STOP_WORDS]
    seen: list[str] = []
    for t in filtered:
        if t not in seen:
            seen.append(t)
        if len(seen) >= 3:
            break
    return seen or ["creator"]


async def _fetch_image_caption(asset_id: str) -> str:
    qdrant = get_qdrant()
    try:
        scroll = await qdrant.scroll(
            collection_name=settings.qdrant_collection,
            scroll_filter=Filter(
                must=[
                    FieldCondition(key="asset_id", match=MatchValue(value=asset_id)),
                    FieldCondition(key="kind", match=MatchValue(value="frame")),
                ]
            ),
            limit=1,
            with_payload=True,
        )
        points, _ = scroll
        if points and points[0].payload:
            return str(points[0].payload.get("text", ""))
    except Exception as exc:  # noqa: BLE001
        log.warning(
            "frameos.analysis.image_caption_lookup_failed",
            asset_id=asset_id,
            error=str(exc),
        )
    return ""


async def _stub_analysis(asset_id: str, s3_key: str, filename: str) -> Analysis:
    source_bytes = await storage.get_object(s3_key)
    suffix = Path(filename).suffix or ".mp4"
    with tempfile.NamedTemporaryFile(suffix=suffix, delete=False) as tmp:
        tmp.write(source_bytes)
        tmp_path = tmp.name

    duration = await ffmpeg_helper.async_probe_duration(tmp_path)
    if duration <= 0:
        duration = 60.0

    transcript_segments = await _fetch_transcript_segments(asset_id)

    if transcript_segments:
        segments = [
            ScoredSegment(
                start_seconds=float(start),
                end_seconds=float(end),
                label=text.strip() or f"segment {i + 1}",
                transcript_excerpt=text.strip(),
                virality_score=50.0 + (i * 7) % 40,
                b_roll_keywords=_keywords_from_text(text),
            )
            for i, (start, end, text) in enumerate(transcript_segments)
        ]
        chapter_count = max(1, len(segments) // 3)
        chapters = [
            Chapter(
                start_seconds=segments[i * (len(segments) // chapter_count)].start_seconds,
                title=segments[i * (len(segments) // chapter_count)].label[:48],
            )
            for i in range(chapter_count)
        ]
    else:
        segment_count = max(3, min(8, int(duration // 20)))
        segment_duration = duration / segment_count
        segments = [
            ScoredSegment(
                start_seconds=i * segment_duration,
                end_seconds=(i + 1) * segment_duration,
                label=f"segment {i + 1}",
                transcript_excerpt="(stub mode, no real transcript)",
                virality_score=50.0 + (i * 5) % 40,
                b_roll_keywords=["abstract", "creator"],
            )
            for i in range(segment_count)
        ]
        chapters = [
            Chapter(start_seconds=i * segment_duration * 2, title=f"chapter {i + 1}")
            for i in range(max(1, segment_count // 2))
        ]

    sample_count = 30
    retention_curve = [max(0.1, 1.0 - (i / sample_count) * 0.6) for i in range(sample_count)]
    heatmap = [((-1) ** i) * 0.5 for i in range(sample_count)]

    return Analysis(
        asset_id=asset_id,
        duration_seconds=duration,
        transcript_index="(stub mode, no real transcript)",
        segments=segments,
        chapters=chapters,
        retention_curve=retention_curve,
        heatmap=heatmap,
        music_mood="neutral",
        virality_score=55.0,
    )
