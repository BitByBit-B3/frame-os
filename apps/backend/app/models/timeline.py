from typing import Literal

from pydantic import BaseModel, ConfigDict, Field


class ClipTransform(BaseModel):
    crop: Literal["9:16", "1:1", "16:9"] | None = None
    zoom: float = 1.0
    track_face: bool = False


class Clip(BaseModel):
    model_config = ConfigDict(populate_by_name=True)

    id: str
    source: str
    in_seconds: float = Field(alias="in")
    out_seconds: float = Field(alias="out")
    start: float
    transform: ClipTransform = Field(default_factory=ClipTransform)


class Caption(BaseModel):
    text: str
    start: float
    end: float
    style: Literal["default", "highlight", "viral"] = "default"


class BRollSlot(BaseModel):
    id: str
    start: float
    duration: float
    source: str | None = None
    keyword: str | None = None
    status: Literal["pending", "fetching", "generating", "ready", "failed"] = "pending"


class MusicSlot(BaseModel):
    mood: str
    start: float = 0.0
    duration: float | None = None
    source: str | None = None
    status: Literal["pending", "generating", "ready", "failed"] = "pending"


class ImageStill(BaseModel):
    id: str
    source: str
    start: float
    duration: float
    transform: ClipTransform = Field(default_factory=ClipTransform)


TrackKind = Literal["video", "audio", "captions", "broll", "music", "image"]


class Track(BaseModel):
    kind: TrackKind
    clips: list[Clip] = []
    captions: list[Caption] = []
    broll: list[BRollSlot] = []
    music: list[MusicSlot] = []
    image_stills: list[ImageStill] = []


class TimelineMetadata(BaseModel):
    gemini_plan_id: str | None = None
    virality_score: float | None = None
    target_aspect: str = "16:9"
    target_duration: float | None = None


class Timeline(BaseModel):
    duration: float
    tracks: list[Track] = []
    metadata: TimelineMetadata = Field(default_factory=TimelineMetadata)
