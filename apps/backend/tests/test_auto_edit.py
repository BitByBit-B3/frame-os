from fastapi.testclient import TestClient

from app.core.registry import AssetRecord, register_asset
from tests.conftest import FakeProvider, FakeQdrant, FakeStorage


def test_auto_edit_stub_mode_when_no_gemini_key(
    client: TestClient,
    fake_storage: FakeStorage,
    fake_provider: FakeProvider,
    fake_qdrant: FakeQdrant,
    stub_ffmpeg: object,
    stub_gemini: None,
    mp4_bytes: bytes,
) -> None:
    s3_key = "assets/clip-x.mp4"
    fake_storage.objects[s3_key] = mp4_bytes
    register_asset(
        AssetRecord(
            asset_id="clip-x",
            filename="clip.mp4",
            s3_key=s3_key,
            size_bytes=len(mp4_bytes),
            content_type="video/mp4",
            kind="video",
        )
    )

    response = client.post(
        "/auto-edit",
        json={"asset_id": "clip-x", "goal": "make it tighter"},
    )
    assert response.status_code == 200
    body = response.json()
    assert body["stubbed"] is True
    assert body["timeline"]["duration"] > 0
    track_kinds = {t["kind"] for t in body["timeline"]["tracks"]}
    assert "video" in track_kinds
    assert "captions" in track_kinds


def test_auto_edit_404_for_missing_asset(
    client: TestClient,
    fake_provider: FakeProvider,
    stub_gemini: None,
) -> None:
    response = client.post(
        "/auto-edit",
        json={"asset_id": "ghost", "goal": "do it"},
    )
    assert response.status_code == 404


def test_auto_edit_image_returns_image_timeline(
    client: TestClient,
    fake_storage: FakeStorage,
    fake_qdrant: FakeQdrant,
    fake_provider: FakeProvider,
    stub_gemini: None,
    png_bytes: bytes,
) -> None:
    s3_key = "assets/img-1.jpg"
    fake_storage.objects[s3_key] = png_bytes
    register_asset(
        AssetRecord(
            asset_id="img-1",
            filename="img.jpg",
            s3_key=s3_key,
            size_bytes=len(png_bytes),
            content_type="image/jpeg",
            kind="image",
        )
    )

    response = client.post(
        "/auto-edit",
        json={"asset_id": "img-1", "goal": "polaroid moment"},
    )
    assert response.status_code == 200
    body = response.json()
    assert body["stubbed"] is False
    track_kinds = {t["kind"] for t in body["timeline"]["tracks"]}
    assert "image" in track_kinds
    assert "captions" in track_kinds
