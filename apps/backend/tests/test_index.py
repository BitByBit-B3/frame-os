from fastapi.testclient import TestClient

from app.core.registry import AssetRecord, register_asset
from tests.conftest import FakeQdrant, FakeStorage


def _seed_asset(
    fake_storage: FakeStorage,
    asset_id: str,
    filename: str,
    kind: str,
    body: bytes,
) -> AssetRecord:
    s3_key = f"assets/{asset_id}"
    record = AssetRecord(
        asset_id=asset_id,
        filename=filename,
        s3_key=s3_key,
        size_bytes=len(body),
        content_type="video/mp4" if kind == "video" else (
            "image/jpeg" if kind == "image" else "audio/mpeg"
        ),
        kind=kind,
    )
    register_asset(record)
    fake_storage.objects[s3_key] = body
    return record


def test_index_video_runs_transcription_path(
    client: TestClient,
    fake_storage: FakeStorage,
    fake_qdrant: FakeQdrant,
    stub_embeddings: None,
    stub_whisper: None,
    mp4_bytes: bytes,
) -> None:
    _seed_asset(fake_storage, "vid-1", "clip.mp4", "video", mp4_bytes)
    response = client.post(
        "/index",
        json={"asset_id": "vid-1", "include_frames": False},
    )
    assert response.status_code == 200
    body = response.json()
    assert body["asset_id"] == "vid-1"
    assert body["transcript_segments_indexed"] >= 1
    assert body["frames_indexed"] == 0


def test_index_video_with_frames(
    client: TestClient,
    fake_storage: FakeStorage,
    fake_qdrant: FakeQdrant,
    stub_embeddings: None,
    stub_whisper: None,
    stub_frames: None,
    mp4_bytes: bytes,
) -> None:
    _seed_asset(fake_storage, "vid-2", "clip.mp4", "video", mp4_bytes)
    response = client.post(
        "/index",
        json={"asset_id": "vid-2", "include_frames": True},
    )
    assert response.status_code == 200
    body = response.json()
    assert body["frames_indexed"] == 2


def test_index_image_dispatches_image_path(
    client: TestClient,
    fake_storage: FakeStorage,
    fake_qdrant: FakeQdrant,
    stub_embeddings: None,
    png_bytes: bytes,
) -> None:
    _seed_asset(fake_storage, "img-1", "photo.jpg", "image", png_bytes)
    response = client.post("/index", json={"asset_id": "img-1"})
    assert response.status_code == 200
    body = response.json()
    assert body["asset_id"] == "img-1"
    assert body["frames_indexed"] == 1
    assert body["transcript_segments_indexed"] == 0


def test_index_audio_dispatches_audio_path(
    client: TestClient,
    fake_storage: FakeStorage,
    fake_qdrant: FakeQdrant,
    stub_embeddings: None,
    stub_whisper: None,
    mp3_bytes: bytes,
) -> None:
    _seed_asset(fake_storage, "aud-1", "voice.mp3", "audio", mp3_bytes)
    response = client.post("/index", json={"asset_id": "aud-1"})
    assert response.status_code == 200
    body = response.json()
    assert body["asset_id"] == "aud-1"
    assert body["frames_indexed"] == 0
    assert body["transcript_segments_indexed"] >= 1


def test_index_404_for_missing_asset(
    client: TestClient,
    fake_qdrant: FakeQdrant,
    stub_embeddings: None,
) -> None:
    response = client.post("/index", json={"asset_id": "ghost"})
    assert response.status_code == 404
