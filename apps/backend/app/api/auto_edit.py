import structlog
from fastapi import APIRouter, HTTPException
from google import genai
from google.genai import types
from pydantic import BaseModel

from app.api.analysis import AnalysisRequest, analyze
from app.core.prompts import AUTO_EDIT_PROMPT_TEMPLATE
from app.core.registry import get_asset
from app.core.settings import settings
from app.models.analysis import Analysis
from app.models.timeline import Timeline

log = structlog.get_logger()
router = APIRouter(prefix="/auto-edit", tags=["auto-edit"])


class AutoEditRequest(BaseModel):
    asset_id: str
    goal: str


class AutoEditResponse(BaseModel):
    timeline: Timeline
    analysis: Analysis


@router.post("", response_model=AutoEditResponse)
async def auto_edit(request: AutoEditRequest) -> AutoEditResponse:
    record = get_asset(request.asset_id)
    if record is None:
        raise HTTPException(404, f"asset {request.asset_id} not found")
    if not settings.gemini_api_key:
        raise HTTPException(500, "GEMINI_API_KEY not configured")

    log.info(
        "frameos.auto_edit.starting",
        asset_id=request.asset_id,
        goal_chars=len(request.goal),
    )

    analysis = await analyze(AnalysisRequest(asset_id=request.asset_id))

    prompt = AUTO_EDIT_PROMPT_TEMPLATE.format(
        goal=request.goal,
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
        raise HTTPException(502, "Gemini Flash returned unparseable timeline")

    log.info(
        "frameos.auto_edit.done",
        asset_id=request.asset_id,
        duration=timeline.duration,
        tracks=len(timeline.tracks),
    )
    return AutoEditResponse(timeline=timeline, analysis=analysis)
