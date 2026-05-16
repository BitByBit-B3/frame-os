from unittest.mock import MagicMock

import pytest

from app.core import project_context
from app.core.registry import AssetRecord, register_asset
from tests.conftest import FakeQdrant


@pytest.mark.asyncio
async def test_build_for_chat_empty_when_no_project_id() -> None:
    result = await project_context.build_for_chat(None)
    assert result == ""


@pytest.mark.asyncio
async def test_build_for_chat_empty_when_project_missing(fake_qdrant: FakeQdrant) -> None:
    result = await project_context.build_for_chat("missing-id")
    assert result == ""


@pytest.mark.asyncio
async def test_build_for_chat_aggregates_transcript_and_frames(
    fake_qdrant: FakeQdrant,
) -> None:
    record = AssetRecord(
        asset_id="asset-1",
        filename="clip.mp4",
        s3_key="assets/asset-1.mp4",
        size_bytes=1024,
        content_type="video/mp4",
        kind="video",
        duration_seconds=12.0,
        project_id="proj-1",
        created_at="2024-01-01T00:00:00Z",
    )
    register_asset(record)

    transcript = MagicMock(payload={"kind": "transcript", "timestamp": 1.0, "text": "hello"})
    frame = MagicMock(payload={"kind": "frame", "timestamp": 5.0, "text": "sunset over hills"})
    fake_qdrant.set_scroll_points([transcript, frame])

    context = await project_context.build_for_chat("proj-1")

    assert "Project assets (1):" in context
    assert "ASSET asset-1" in context
    assert "clip.mp4" in context
    assert "TRANSCRIPT" in context
    assert "hello" in context
    assert "FRAMES" in context
    assert "sunset over hills" in context


@pytest.mark.asyncio
async def test_build_for_chat_caps_at_3000_chars(fake_qdrant: FakeQdrant) -> None:
    for i in range(20):
        record = AssetRecord(
            asset_id=f"asset-{i}",
            filename=f"clip-{i}.mp4",
            s3_key=f"assets/asset-{i}.mp4",
            size_bytes=1024,
            content_type="video/mp4",
            kind="video",
            project_id="proj-big",
            created_at=f"2024-01-{i + 1:02d}T00:00:00Z",
        )
        register_asset(record)

    fake_qdrant.set_scroll_points(
        [MagicMock(payload={"kind": "transcript", "timestamp": 0.0, "text": "x" * 200})]
    )

    context = await project_context.build_for_chat("proj-big")
    assert len(context) <= 3500
    assert context.startswith("Project assets (20):")
