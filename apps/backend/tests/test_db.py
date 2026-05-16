import pytest

from app.core import db
from app.core.registry import (
    AssetRecord,
    hydrate_assets_from_db,
    persist_asset,
    register_asset,
)


@pytest.mark.asyncio
async def test_init_db_creates_tables() -> None:
    await db.init_db()
    row = await db.fetch_one(
        "SELECT name FROM sqlite_master WHERE type='table' AND name='projects'"
    )
    assert row is not None
    assert row["name"] == "projects"
    row = await db.fetch_one(
        "SELECT name FROM sqlite_master WHERE type='table' AND name='assets'"
    )
    assert row is not None
    assert row["name"] == "assets"


@pytest.mark.asyncio
async def test_execute_and_fetch_one_round_trip() -> None:
    await db.execute(
        """
        INSERT INTO projects (id, name, created_at, updated_at, target_aspect)
        VALUES (?, ?, ?, ?, ?)
        """,
        ("p1", "alpha", "2024-01-01T00:00:00Z", "2024-01-01T00:00:00Z", "16:9"),
    )
    row = await db.fetch_one("SELECT id, name FROM projects WHERE id = ?", ("p1",))
    assert row is not None
    assert row["id"] == "p1"
    assert row["name"] == "alpha"


@pytest.mark.asyncio
async def test_persist_asset_and_hydrate_round_trip() -> None:
    record = AssetRecord(
        asset_id="a1",
        filename="clip.mp4",
        s3_key="assets/a1.mp4",
        size_bytes=2048,
        content_type="video/mp4",
        kind="video",
    )
    register_asset(record)
    await persist_asset(record)

    from app.core.registry import _assets

    _assets.clear()
    count = await hydrate_assets_from_db()
    assert count == 1
    assert _assets["a1"].filename == "clip.mp4"
    assert _assets["a1"].kind == "video"
    assert _assets["a1"].size_bytes == 2048


@pytest.mark.asyncio
async def test_persist_asset_upsert_on_conflict() -> None:
    record = AssetRecord(
        asset_id="a2",
        filename="orig.mp4",
        s3_key="assets/a2.mp4",
        size_bytes=100,
        content_type="video/mp4",
    )
    await persist_asset(record)
    record.filename = "renamed.mp4"
    record.size_bytes = 200
    await persist_asset(record)
    row = await db.fetch_one(
        "SELECT filename, size_bytes FROM assets WHERE id = ?", ("a2",)
    )
    assert row is not None
    assert row["filename"] == "renamed.mp4"
    assert row["size_bytes"] == 200
