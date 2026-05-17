from fastapi.testclient import TestClient

from app.core.registry import AssetRecord, register_asset
from app.models.timeline import Timeline
from tests.conftest import FakeProvider, FakeQdrant, FakeStorage


def _register_video(asset_id: str, filename: str, body: bytes, fake_storage: FakeStorage) -> None:
    s3_key = f"assets/{asset_id}.mp4"
    fake_storage.objects[s3_key] = body
    register_asset(
        AssetRecord(
            asset_id=asset_id,
            filename=filename,
            s3_key=s3_key,
            size_bytes=len(body),
            content_type="video/mp4",
            kind="video",
        )
    )


def test_auto_edit_append_empty_timeline_returns_single_asset(
    client: TestClient,
    fake_storage: FakeStorage,
    fake_provider: FakeProvider,
    fake_qdrant: FakeQdrant,
    stub_ffmpeg: object,
    stub_gemini: None,
    mp4_bytes: bytes,
) -> None:
    _register_video("solo-asset", "solo.mp4", mp4_bytes, fake_storage)

    empty = Timeline(duration=0.0, tracks=[])
    response = client.post(
        "/auto-edit/append",
        json={
            "asset_id": "solo-asset",
            "timeline": empty.model_dump(by_alias=True),
            "goal": "append best clips",
        },
    )
    assert response.status_code == 200
    body = response.json()
    assert body["timeline"]["duration"] > 0
    video_tracks = [t for t in body["timeline"]["tracks"] if t["kind"] == "video"]
    assert len(video_tracks) == 1
    assert all(c["source"] == "solo-asset" for c in video_tracks[0]["clips"])


def test_auto_edit_append_non_empty_timeline_appends_with_offset(
    client: TestClient,
    fake_storage: FakeStorage,
    fake_provider: FakeProvider,
    fake_qdrant: FakeQdrant,
    stub_ffmpeg: object,
    stub_gemini: None,
    mp4_bytes: bytes,
) -> None:
    _register_video("first-asset", "first.mp4", mp4_bytes, fake_storage)
    _register_video("second-asset", "second.mp4", mp4_bytes, fake_storage)

    first_response = client.post(
        "/auto-edit",
        json={"asset_id": "first-asset", "goal": "tighter"},
    )
    assert first_response.status_code == 200
    first_timeline = first_response.json()["timeline"]
    first_duration = first_timeline["duration"]
    assert first_duration > 0

    append_response = client.post(
        "/auto-edit/append",
        json={
            "asset_id": "second-asset",
            "timeline": first_timeline,
            "goal": "append best clips",
        },
    )
    assert append_response.status_code == 200
    merged = append_response.json()["timeline"]

    video_track = next(t for t in merged["tracks"] if t["kind"] == "video")
    sources = {c["source"] for c in video_track["clips"]}
    assert "first-asset" in sources
    assert "second-asset" in sources

    second_clips = [c for c in video_track["clips"] if c["source"] == "second-asset"]
    assert second_clips
    for clip in second_clips:
        assert clip["start"] >= first_duration - 1e-6

    assert merged["duration"] > first_duration
    assert merged["metadata"]["target_duration"] == merged["duration"]
