from dataclasses import dataclass
from typing import Literal, Optional

from app.models.timeline import Timeline


@dataclass
class AssetRecord:
    asset_id: str
    filename: str
    s3_key: str
    size_bytes: int
    content_type: str
    gemini_file_name: Optional[str] = None
    duration_seconds: Optional[float] = None
    kind: Literal["video", "image", "audio"] = "video"


@dataclass
class ProjectRecord:
    project_id: str
    name: str
    asset_ids: list[str]
    timeline: Optional[Timeline] = None


_assets: dict[str, AssetRecord] = {}
_projects: dict[str, ProjectRecord] = {}


def register_asset(record: AssetRecord) -> None:
    _assets[record.asset_id] = record


def get_asset(asset_id: str) -> Optional[AssetRecord]:
    return _assets.get(asset_id)


def all_assets() -> list[AssetRecord]:
    return list(_assets.values())


def register_project(record: ProjectRecord) -> None:
    _projects[record.project_id] = record


def get_project(project_id: str) -> Optional[ProjectRecord]:
    return _projects.get(project_id)


def update_project_timeline(project_id: str, timeline: Timeline) -> None:
    project = _projects.get(project_id)
    if project is None:
        return
    project.timeline = timeline


def all_projects() -> list[ProjectRecord]:
    return list(_projects.values())
