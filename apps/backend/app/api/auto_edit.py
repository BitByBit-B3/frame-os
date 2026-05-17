import structlog
from fastapi import APIRouter, Depends, HTTPException
from google import genai
from google.genai import types
from pydantic import BaseModel

from app.api.analysis import AnalysisRequest, _do_analyze
from app.core.llm import LLMProvider, provider_from_header
from app.core.prompts import AUTO_EDIT_PROMPT_TEMPLATE
from app.core.registry import get_asset
from app.core.settings import is_real_gemini_key, settings
from app.core.transcripts import fetch_transcript_segments
from app.models.analysis import Analysis
from app.models.timeline import (
    BRollSlot,
    Caption,
    Clip,
    ClipTransform,
    ImageStill,
    MusicSlot,
    Timeline,
    TimelineMetadata,
    Track,
)

log = structlog.get_logger()
router = APIRouter(prefix="/auto-edit", tags=["auto-edit"])


class AutoEditRequest(BaseModel):
    asset_id: str
    goal: str
    project_id: str | None = None


class AutoEditResponse(BaseModel):
    timeline: Timeline
    analysis: Analysis
    stubbed: bool = False


@router.post("", response_model=AutoEditResponse)
async def auto_edit(
    request: AutoEditRequest,
    provider: LLMProvider = Depends(provider_from_header),
) -> AutoEditResponse:
    record = get_asset(request.asset_id)
    if record is None:
        raise HTTPException(404, f"asset {request.asset_id} not found")

    analysis = await _do_analyze(
        AnalysisRequest(asset_id=request.asset_id, project_id=request.project_id),
        provider,
    )

    if record.kind == "image":
        timeline = _image_timeline(request.asset_id, analysis)
        return AutoEditResponse(timeline=timeline, analysis=analysis, stubbed=False)

    if provider.name == "gemini" and is_real_gemini_key() and record.kind == "video":
        try:
            timeline = await _gemini_timeline(request.goal, analysis)
            return AutoEditResponse(timeline=timeline, analysis=analysis, stubbed=False)
        except Exception as exc:  # noqa: BLE001
            log.warning(
                "frameos.auto_edit.gemini_failed_falling_back_to_stub",
                asset_id=request.asset_id,
                error=str(exc),
            )

    log.info("frameos.auto_edit.stub_mode", asset_id=request.asset_id)
    transcript_rows = await _fetch_transcript_for_stub(request.asset_id)
    timeline = _stub_timeline(request.asset_id, analysis, transcript_rows)
    return AutoEditResponse(timeline=timeline, analysis=analysis, stubbed=True)


async def _fetch_transcript_for_stub(asset_id: str) -> list[tuple[float, float, str]]:
    try:
        return await fetch_transcript_segments(asset_id)
    except Exception as exc:  # noqa: BLE001
        log.warning(
            "frameos.auto_edit.transcript_fetch_failed",
            asset_id=asset_id,
            error=str(exc),
        )
        return []


async def _gemini_timeline(goal: str, analysis: Analysis) -> Timeline:
    prompt = AUTO_EDIT_PROMPT_TEMPLATE.format(
        goal=goal,
        analysis_json=analysis.model_dump_json(indent=2),
    )
    client = genai.Client(api_key=settings.gemini_api_key)
    response = await client.aio.models.generate_content(
        model="gemini-2.5-flash",
        contents=[prompt],
        config=types.GenerateContentConfig(
            response_mime_type="application/json",
            response_schema=Timeline,
        ),
    )
    timeline = response.parsed
    if not isinstance(timeline, Timeline):
        raise RuntimeError("Gemini Flash returned unparseable timeline")
    return timeline


def _image_timeline(asset_id: str, analysis: Analysis) -> Timeline:
    duration = 3.0
    caption_text = analysis.segments[0].label if analysis.segments else "image"
    return Timeline(
        duration=duration,
        tracks=[
            Track(
                kind="image",
                image_stills=[
                    ImageStill(
                        id="i0",
                        source=asset_id,
                        start=0.0,
                        duration=duration,
                    )
                ],
            ),
            Track(
                kind="captions",
                captions=[Caption(text=caption_text, start=0.0, end=duration, style="default")],
            ),
        ],
        metadata=TimelineMetadata(
            target_aspect="16:9",
            target_duration=duration,
            virality_score=analysis.virality_score,
        ),
    )


def _stub_timeline(
    asset_id: str,
    analysis: Analysis,
    transcript_rows: list[tuple[float, float, str]] | None = None,
) -> Timeline:
    top = sorted(analysis.segments, key=lambda s: s.virality_score, reverse=True)[:5]
    top.sort(key=lambda s: s.start_seconds)

    clips: list[Clip] = []
    captions: list[Caption] = []
    broll: list[BRollSlot] = []
    cursor = 0.0
    transcript_rows = transcript_rows or []
    for i, seg in enumerate(top):
        seg_dur = max(0.5, seg.end_seconds - seg.start_seconds)
        clips.append(
            Clip(
                id=f"c{i}",
                source=asset_id,
                **{"in": seg.start_seconds, "out": seg.end_seconds},
                start=cursor,
                transform=ClipTransform(crop="16:9"),
            )
        )

        clip_captions = [
            (t_start, t_end, t_text)
            for t_start, t_end, t_text in transcript_rows
            if t_end > seg.start_seconds and t_start < seg.end_seconds and t_text
        ]
        if clip_captions:
            for t_start, t_end, t_text in clip_captions:
                start_in_clip = max(0.0, t_start - seg.start_seconds)
                end_in_clip = min(seg_dur, t_end - seg.start_seconds)
                if end_in_clip <= start_in_clip:
                    continue
                captions.append(
                    Caption(
                        text=t_text,
                        start=cursor + start_in_clip,
                        end=cursor + end_in_clip,
                        style="default",
                    )
                )
        else:
            captions.append(
                Caption(
                    text=seg.label,
                    start=cursor,
                    end=cursor + seg_dur,
                    style="default",
                )
            )
        broll_keyword = seg.b_roll_keywords[0] if seg.b_roll_keywords else seg.label
        broll_offset = min(1.0, seg_dur * 0.25)
        broll_duration = max(0.5, min(2.0, seg_dur - broll_offset))
        broll.append(
            BRollSlot(
                id=f"b{i}",
                start=cursor + broll_offset,
                duration=broll_duration,
                keyword=broll_keyword,
                status="pending",
            )
        )
        cursor += seg_dur

    music = MusicSlot(mood=analysis.music_mood, start=0.0, duration=cursor)

    dialogue_clip = Clip(
        id="a0",
        source=asset_id,
        **{"in": 0.0, "out": cursor},
        start=0.0,
    )

    tracks: list[Track] = [Track(kind="video", clips=clips)]
    if captions:
        tracks.append(Track(kind="captions", captions=captions))
    if broll:
        tracks.append(Track(kind="broll", broll=broll))
    tracks.append(Track(kind="audio", clips=[dialogue_clip]))
    return Timeline(
        duration=cursor,
        tracks=tracks,
        metadata=TimelineMetadata(
            target_aspect="16:9",
            target_duration=cursor,
            virality_score=analysis.virality_score,
        ),
    )
