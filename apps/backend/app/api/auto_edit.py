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
    timeline = _stub_timeline(request.asset_id, analysis)
    return AutoEditResponse(timeline=timeline, analysis=analysis, stubbed=True)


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


def _stub_timeline(asset_id: str, analysis: Analysis) -> Timeline:
    top = sorted(analysis.segments, key=lambda s: s.virality_score, reverse=True)[:5]
    top.sort(key=lambda s: s.start_seconds)

    clips: list[Clip] = []
    captions: list[Caption] = []
    broll: list[BRollSlot] = []
    cursor = 0.0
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

    return Timeline(
        duration=cursor,
        tracks=[
            Track(kind="video", clips=clips),
            Track(kind="captions", captions=captions),
            Track(kind="broll", broll=broll),
            Track(kind="audio", clips=[dialogue_clip]),
            Track(kind="music", music=[music]),
        ],
        metadata=TimelineMetadata(
            target_aspect="16:9",
            target_duration=cursor,
            virality_score=analysis.virality_score,
        ),
    )
