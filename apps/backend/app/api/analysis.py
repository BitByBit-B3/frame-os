import structlog
from fastapi import APIRouter, HTTPException
from google import genai
from google.genai import types
from pydantic import BaseModel

from app.core.prompts import ANALYSIS_PROMPT
from app.core.registry import get_asset
from app.core.settings import settings
from app.models.analysis import Analysis

log = structlog.get_logger()
router = APIRouter(prefix="/analysis", tags=["analysis"])


class AnalysisRequest(BaseModel):
    asset_id: str


@router.post("", response_model=Analysis)
async def analyze(request: AnalysisRequest) -> Analysis:
    record = get_asset(request.asset_id)
    if record is None:
        raise HTTPException(404, f"asset {request.asset_id} not found")
    if not record.gemini_file_name:
        raise HTTPException(
            400,
            f"asset {request.asset_id} has no Gemini File API handle; upload likely failed",
        )
    if not settings.gemini_api_key:
        raise HTTPException(500, "GEMINI_API_KEY not configured")

    client = genai.Client(api_key=settings.gemini_api_key)
    gemini_file = await client.aio.files.get(name=record.gemini_file_name)

    log.info("frameos.analysis.starting", asset_id=request.asset_id)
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
        raise HTTPException(502, "Gemini returned unparseable analysis")

    parsed.asset_id = request.asset_id
    log.info(
        "frameos.analysis.done",
        asset_id=request.asset_id,
        segments=len(parsed.segments),
        duration=parsed.duration_seconds,
    )
    return parsed
