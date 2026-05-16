from __future__ import annotations

import json
import uuid
from datetime import UTC, datetime
from typing import Any

import structlog
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel

from app.core import db
from app.core.registry import set_asset_project

log = structlog.get_logger()
router = APIRouter(prefix="/projects", tags=["projects"])


class ProjectIn(BaseModel):
    name: str
    target_aspect: str = "16:9"
    target_duration_seconds: float | None = None


class ProjectPatch(BaseModel):
    name: str | None = None
    target_aspect: str | None = None
    target_duration_seconds: float | None = None


class ProjectSummary(BaseModel):
    id: str
    name: str
    created_at: str
    updated_at: str
    target_aspect: str
    target_duration_seconds: float | None
    asset_count: int


class AssetSummary(BaseModel):
    asset_id: str
    project_id: str | None
    filename: str
    s3_key: str
    size_bytes: int
    content_type: str
    kind: str
    gemini_file_name: str | None
    duration_seconds: float | None
    created_at: str | None


async def _count_assets(project_id: str) -> int:
    row = await db.fetch_one(
        "SELECT COUNT(*) AS n FROM assets WHERE project_id = ?",
        (project_id,),
    )
    if row is None:
        return 0
    return int(row["n"])


async def _summary_from_row(row: object) -> ProjectSummary:
    project_id = row["id"]  # type: ignore[index]
    asset_count = await _count_assets(project_id)
    return ProjectSummary(
        id=project_id,
        name=row["name"],  # type: ignore[index]
        created_at=row["created_at"],  # type: ignore[index]
        updated_at=row["updated_at"],  # type: ignore[index]
        target_aspect=row["target_aspect"] or "16:9",  # type: ignore[index]
        target_duration_seconds=row["target_duration_seconds"],  # type: ignore[index]
        asset_count=asset_count,
    )


async def _load_project_row(project_id: str) -> object | None:
    return await db.fetch_one(
        """
        SELECT id, name, created_at, updated_at, target_aspect,
               target_duration_seconds
        FROM projects WHERE id = ?
        """,
        (project_id,),
    )


@router.post("", response_model=ProjectSummary, status_code=201)
async def create_project(payload: ProjectIn) -> ProjectSummary:
    name = payload.name.strip()
    if not name:
        raise HTTPException(400, "project name required")

    project_id = str(uuid.uuid4())
    now = datetime.now(UTC).isoformat()
    await db.execute(
        """
        INSERT INTO projects (
            id, name, created_at, updated_at, target_aspect, target_duration_seconds
        ) VALUES (?, ?, ?, ?, ?, ?)
        """,
        (
            project_id,
            name,
            now,
            now,
            payload.target_aspect,
            payload.target_duration_seconds,
        ),
    )
    row = await _load_project_row(project_id)
    if row is None:
        raise HTTPException(500, "failed to load created project")
    return await _summary_from_row(row)


@router.get("", response_model=list[ProjectSummary])
async def list_projects() -> list[ProjectSummary]:
    rows = await db.fetch_all(
        """
        SELECT id, name, created_at, updated_at, target_aspect,
               target_duration_seconds
        FROM projects
        ORDER BY datetime(updated_at) DESC
        """
    )
    return [await _summary_from_row(row) for row in rows]


@router.get("/{project_id}", response_model=ProjectSummary)
async def get_project(project_id: str) -> ProjectSummary:
    row = await _load_project_row(project_id)
    if row is None:
        raise HTTPException(404, f"project {project_id} not found")
    return await _summary_from_row(row)


@router.patch("/{project_id}", response_model=ProjectSummary)
async def update_project(project_id: str, payload: ProjectPatch) -> ProjectSummary:
    row = await _load_project_row(project_id)
    if row is None:
        raise HTTPException(404, f"project {project_id} not found")

    allowed = ("name", "target_aspect", "target_duration_seconds")
    updates: dict[str, object] = {}
    if payload.name is not None:
        cleaned = payload.name.strip()
        if not cleaned:
            raise HTTPException(400, "project name cannot be blank")
        updates["name"] = cleaned
    if payload.target_aspect is not None:
        updates["target_aspect"] = payload.target_aspect
    if payload.target_duration_seconds is not None:
        updates["target_duration_seconds"] = payload.target_duration_seconds

    if updates:
        for key in updates:
            if key not in allowed:
                raise HTTPException(400, f"unknown field: {key}")
        set_clause = ", ".join(f"{key} = ?" for key in updates)
        params: list[object] = list(updates.values())
        params.append(datetime.now(UTC).isoformat())
        params.append(project_id)
        await db.execute(
            f"UPDATE projects SET {set_clause}, updated_at = ? WHERE id = ?",  # noqa: S608
            tuple(params),
        )

    refreshed = await _load_project_row(project_id)
    if refreshed is None:
        raise HTTPException(404, f"project {project_id} not found")
    return await _summary_from_row(refreshed)


@router.delete("/{project_id}", status_code=204)
async def delete_project(project_id: str) -> None:
    row = await _load_project_row(project_id)
    if row is None:
        raise HTTPException(404, f"project {project_id} not found")

    affected = await db.fetch_all(
        "SELECT id FROM assets WHERE project_id = ?",
        (project_id,),
    )
    await db.execute(
        "UPDATE assets SET project_id = NULL WHERE project_id = ?",
        (project_id,),
    )
    await db.execute("DELETE FROM projects WHERE id = ?", (project_id,))

    for asset_row in affected:
        set_asset_project(asset_row["id"], None)


@router.get("/{project_id}/assets", response_model=list[AssetSummary])
async def list_project_assets(project_id: str) -> list[AssetSummary]:
    row = await _load_project_row(project_id)
    if row is None:
        raise HTTPException(404, f"project {project_id} not found")

    rows = await db.fetch_all(
        """
        SELECT id, project_id, filename, s3_key, size_bytes, content_type,
               kind, gemini_file_name, duration_seconds, created_at
        FROM assets
        WHERE project_id = ?
        ORDER BY datetime(created_at) ASC
        """,
        (project_id,),
    )

    summaries: list[AssetSummary] = []
    for asset_row in rows:
        summaries.append(
            AssetSummary(
                asset_id=asset_row["id"],
                project_id=asset_row["project_id"],
                filename=asset_row["filename"],
                s3_key=asset_row["s3_key"],
                size_bytes=int(asset_row["size_bytes"] or 0),
                content_type=asset_row["content_type"] or "application/octet-stream",
                kind=asset_row["kind"] or "video",
                gemini_file_name=asset_row["gemini_file_name"],
                duration_seconds=asset_row["duration_seconds"],
                created_at=asset_row["created_at"],
            )
        )
    return summaries


class TimelineEnvelope(BaseModel):
    timeline: dict[str, Any]


@router.get("/{project_id}/timeline")
async def get_project_timeline(project_id: str) -> TimelineEnvelope:
    row = await _load_project_row(project_id)
    if row is None:
        raise HTTPException(404, f"project {project_id} not found")
    saved = await db.fetch_one(
        "SELECT timeline_json FROM project_timelines WHERE project_id = ?",
        (project_id,),
    )
    if saved is None:
        return TimelineEnvelope(timeline={})
    return TimelineEnvelope(timeline=json.loads(saved["timeline_json"]))


@router.put("/{project_id}/timeline")
async def put_project_timeline(
    project_id: str, payload: TimelineEnvelope
) -> TimelineEnvelope:
    row = await _load_project_row(project_id)
    if row is None:
        raise HTTPException(404, f"project {project_id} not found")
    now = datetime.now(UTC).isoformat()
    payload_json = json.dumps(payload.timeline)
    await db.execute(
        """
        INSERT INTO project_timelines (project_id, timeline_json, updated_at)
        VALUES (?, ?, ?)
        ON CONFLICT(project_id) DO UPDATE SET
            timeline_json = excluded.timeline_json,
            updated_at = excluded.updated_at
        """,
        (project_id, payload_json, now),
    )
    log.info("frameos.projects.timeline_saved", project_id=project_id)
    return payload
