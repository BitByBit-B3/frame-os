"""Analysis schemas — output of the Gemini 2.5 Pro multimodal call."""

from pydantic import BaseModel, Field


class ScoredSegment(BaseModel):
    """A segment of the source footage scored for virality and quality."""

    start_seconds: float
    end_seconds: float
    label: str
    transcript_excerpt: str
    virality_score: float = Field(ge=0, le=100)
    b_roll_keywords: list[str] = []


class Chapter(BaseModel):
    """A YouTube-style chapter on the source footage."""

    start_seconds: float
    title: str


class Analysis(BaseModel):
    """Complete output of the multimodal analysis pass."""

    asset_id: str
    duration_seconds: float
    transcript_index: str = ""
    segments: list[ScoredSegment] = []
    chapters: list[Chapter] = []
    retention_curve: list[float] = []
    heatmap: list[float] = []
    music_mood: str = "neutral"
    virality_score: float = 0.0
