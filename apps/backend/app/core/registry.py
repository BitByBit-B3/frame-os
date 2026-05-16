from __future__ import annotations

from dataclasses import dataclass
from datetime import UTC, datetime
from typing import Literal

from app.core import db
from app.models.timeline import Timeline


@dataclass
class AssetRecord:
    asset_id: str
    filename: str
    s3_key: str
    size_bytes: int
    content_type: str
    project_id: str | None = None
    gemini_file_name: str | None = None
    duration_seconds: float | None = None
    kind: Literal["video", "image", "audio"] = "video"
    created_at: str | None = None


@dataclass
class ProjectRecord:
    project_id: str
    name: str
    asset_ids: list[str]
    timeline: Timeline | None = None


_assets: dict[str, AssetRecord] = {}
_projects: dict[str, ProjectRecord] = {}


def register_asset(record: AssetRecord) -> None:
    if record.created_at is None:
        record.created_at = datetime.now(UTC).isoformat()
    _assets[record.asset_id] = record


def get_asset(asset_id: str) -> AssetRecord | None:
    return _assets.get(asset_id)


def all_assets() -> list[AssetRecord]:
    return list(_assets.values())


def assets_for_project(project_id: str) -> list[AssetRecord]:
    return [a for a in _assets.values() if a.project_id == project_id]


def remove_asset(asset_id: str) -> None:
    _assets.pop(asset_id, None)


def set_asset_project(asset_id: str, project_id: str | None) -> None:
    record = _assets.get(asset_id)
    if record is None:
        return
    record.project_id = project_id


def register_project(record: ProjectRecord) -> None:
    _projects[record.project_id] = record


def get_project(project_id: str) -> ProjectRecord | None:
    return _projects.get(project_id)


def update_project_timeline(project_id: str, timeline: Timeline) -> None:
    project = _projects.get(project_id)
    if project is None:
        return
    project.timeline = timeline


def all_projects() -> list[ProjectRecord]:
    return list(_projects.values())


async def persist_asset(record: AssetRecord) -> None:
    created_at = record.created_at or datetime.now(UTC).isoformat()
    record.created_at = created_at
    await db.execute(
        """
        INSERT INTO assets (
            id, project_id, filename, s3_key, size_bytes, content_type,
            kind, gemini_file_name, duration_seconds, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        ON CONFLICT(id) DO UPDATE SET
            project_id = excluded.project_id,
            filename = excluded.filename,
            s3_key = excluded.s3_key,
            size_bytes = excluded.size_bytes,
            content_type = excluded.content_type,
            kind = excluded.kind,
            gemini_file_name = excluded.gemini_file_name,
            duration_seconds = excluded.duration_seconds
        """,
        (
            record.asset_id,
            record.project_id,
            record.filename,
            record.s3_key,
            record.size_bytes,
            record.content_type,
            record.kind,
            record.gemini_file_name,
            record.duration_seconds,
            created_at,
        ),
    )


async def update_asset_project(asset_id: str, project_id: str | None) -> None:
    set_asset_project(asset_id, project_id)
    await db.execute(
        "UPDATE assets SET project_id = ? WHERE id = ?",
        (project_id, asset_id),
    )


async def delete_asset(asset_id: str) -> None:
    remove_asset(asset_id)
    await db.execute("DELETE FROM assets WHERE id = ?", (asset_id,))


async def hydrate_assets_from_db() -> int:
    rows = await db.fetch_all(
        """
        SELECT id, project_id, filename, s3_key, size_bytes, content_type,
               kind, gemini_file_name, duration_seconds, created_at
        FROM assets
        """
    )
    count = 0
    for row in rows:
        kind_raw = row["kind"] or "video"
        if kind_raw not in ("video", "image", "audio"):
            kind_raw = "video"
        record = AssetRecord(
            asset_id=row["id"],
            filename=row["filename"],
            s3_key=row["s3_key"],
            size_bytes=int(row["size_bytes"] or 0),
            content_type=row["content_type"] or "application/octet-stream",
            project_id=row["project_id"],
            gemini_file_name=row["gemini_file_name"],
            duration_seconds=row["duration_seconds"],
            kind=kind_raw,
            created_at=row["created_at"],
        )
        _assets[record.asset_id] = record
        count += 1
    return count
