from __future__ import annotations

import os
import tempfile
from pathlib import Path

import aiosqlite
import structlog

from app.core.settings import settings

log = structlog.get_logger()


_SCHEMA = """
CREATE TABLE IF NOT EXISTS projects (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  target_aspect TEXT DEFAULT '16:9',
  target_duration_seconds REAL
);

CREATE TABLE IF NOT EXISTS assets (
  id TEXT PRIMARY KEY,
  project_id TEXT,
  filename TEXT NOT NULL,
  s3_key TEXT NOT NULL,
  size_bytes INTEGER NOT NULL,
  content_type TEXT NOT NULL,
  kind TEXT NOT NULL DEFAULT 'video',
  gemini_file_name TEXT,
  duration_seconds REAL,
  created_at TEXT NOT NULL,
  FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE SET NULL
);

CREATE INDEX IF NOT EXISTS idx_assets_project_id ON assets(project_id);

CREATE TABLE IF NOT EXISTS project_timelines (
  project_id TEXT PRIMARY KEY,
  timeline_json TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE
);
"""


def _resolve_db_path() -> str:
    raw = settings.sqlite_path
    path = Path(raw)
    parent = path.parent
    try:
        parent.mkdir(parents=True, exist_ok=True)
        probe = parent / ".frameos_write_probe"
        probe.write_text("ok")
        probe.unlink(missing_ok=True)
        return str(path)
    except (OSError, PermissionError) as exc:
        fallback = Path(os.getenv("TMPDIR", tempfile.gettempdir())) / "frameos.db"
        log.warning(
            "frameos.db.path_fallback",
            requested=str(path),
            fallback=str(fallback),
            error=str(exc),
        )
        return str(fallback)


_db_path: str | None = None


def get_db_path() -> str:
    global _db_path
    if _db_path is None:
        _db_path = _resolve_db_path()
    return _db_path


def reset_db_path_cache() -> None:
    global _db_path
    _db_path = None


def connect() -> aiosqlite.Connection:
    return aiosqlite.connect(get_db_path())


async def init_db() -> None:
    path = get_db_path()
    log.info("frameos.db.init", path=path)
    async with aiosqlite.connect(path) as conn:
        await conn.execute("PRAGMA foreign_keys = ON")
        await conn.executescript(_SCHEMA)
        await conn.commit()


async def fetch_one(query: str, params: tuple[object, ...] = ()) -> aiosqlite.Row | None:
    async with connect() as conn:
        conn.row_factory = aiosqlite.Row
        await conn.execute("PRAGMA foreign_keys = ON")
        async with conn.execute(query, params) as cursor:
            return await cursor.fetchone()


async def fetch_all(
    query: str, params: tuple[object, ...] = ()
) -> list[aiosqlite.Row]:
    async with connect() as conn:
        conn.row_factory = aiosqlite.Row
        await conn.execute("PRAGMA foreign_keys = ON")
        async with conn.execute(query, params) as cursor:
            return list(await cursor.fetchall())


async def execute(query: str, params: tuple[object, ...] = ()) -> int:
    async with connect() as conn:
        await conn.execute("PRAGMA foreign_keys = ON")
        cursor = await conn.execute(query, params)
        await conn.commit()
        return cursor.rowcount or 0
