"""JSON timeline schema — the canonical shape exchanged with the desktop."""

from typing import Literal

from pydantic import BaseModel, ConfigDict, Field


class ClipTransform(BaseModel):
    """Per-clip visual transform (crop, zoom, face tracking)."""

    crop: Literal["9:16", "1:1", "16:9"] | None = None
    zoom: float = 1.0
    track_face: bool = False


class Clip(BaseModel):
    """A single clip placed on a timeline track."""

    model_config = ConfigDict(populate_by_name=True)

    id: str
    source: str
    in_seconds: float = Field(alias="in", description="start time in source (s)")
    out_seconds: float = Field(alias="out", description="end time in source (s)")
    start: float = Field(description="placement on timeline (s)")
    transform: ClipTransform = Field(default_factory=ClipTransform)


class Caption(BaseModel):
    """A burned-in caption segment."""

    text: str
    start: float
    end: float
    style: Literal["default", "highlight", "viral"] = "default"


class BRollSlot(BaseModel):
    """A b-roll slot — either filled (source URL) or a keyword for gen/search."""

    id: str
    start: float
    duration: float
    source: str | None = None
    keyword: str | None = None
    status: Literal["pending", "fetching", "generating", "ready", "failed"] = "pending"


class MusicSlot(BaseModel):
    """Background music for the whole timeline or a segment."""

    mood: str
    start: float = 0.0
    duration: float | None = None
    source: str | None = None
    status: Literal["pending", "generating", "ready", "failed"] = "pending"


TrackKind = Literal["video", "audio", "captions", "broll", "music"]


class Track(BaseModel):
    """One horizontal track on the timeline."""

    kind: TrackKind
    clips: list[Clip] = []
    captions: list[Caption] = []
    broll: list[BRollSlot] = []
    music: list[MusicSlot] = []


class TimelineMetadata(BaseModel):
    """Top-level metadata attached to a timeline."""

    gemini_plan_id: str | None = None
    virality_score: float | None = None
    target_aspect: str = "16:9"
    target_duration: float | None = None


class Timeline(BaseModel):
    """Editable JSON timeline — output of the auto-edit pipeline."""

    duration: float
    tracks: list[Track] = []
    metadata: TimelineMetadata = Field(default_factory=TimelineMetadata)
