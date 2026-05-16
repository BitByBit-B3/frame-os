from unittest.mock import MagicMock

from fastapi.testclient import TestClient

from app.core.registry import AssetRecord, register_asset
from tests.conftest import FakeProvider, FakeQdrant, FakeStorage


def test_analysis_stub_mode_for_video_without_gemini(
    client: TestClient,
    fake_storage: FakeStorage,
    fake_provider: FakeProvider,
    stub_ffmpeg: object,
    stub_gemini: None,
    mp4_bytes: bytes,
) -> None:
    s3_key = "assets/v1.mp4"
    fake_storage.objects[s3_key] = mp4_bytes
    register_asset(
        AssetRecord(
            asset_id="v1",
            filename="clip.mp4",
            s3_key=s3_key,
            size_bytes=len(mp4_bytes),
            content_type="video/mp4",
            kind="video",
        )
    )

    response = client.post("/analysis", json={"asset_id": "v1"})
    assert response.status_code == 200
    body = response.json()
    assert body["asset_id"] == "v1"
    assert body["duration_seconds"] == 60.0
    assert len(body["segments"]) >= 1
    assert "stub mode" in body["transcript_index"]


def test_analysis_image_returns_degenerate_analysis_with_caption(
    client: TestClient,
    fake_storage: FakeStorage,
    fake_qdrant: FakeQdrant,
    fake_provider: FakeProvider,
    stub_gemini: None,
    png_bytes: bytes,
) -> None:
    s3_key = "assets/img-a.jpg"
    fake_storage.objects[s3_key] = png_bytes
    register_asset(
        AssetRecord(
            asset_id="img-a",
            filename="img.jpg",
            s3_key=s3_key,
            size_bytes=len(png_bytes),
            content_type="image/jpeg",
            kind="image",
        )
    )

    cap = MagicMock(payload={"kind": "frame", "timestamp": 0.0, "text": "a serene beach"})
    fake_qdrant.set_scroll_points([cap])

    response = client.post("/analysis", json={"asset_id": "img-a"})
    assert response.status_code == 200
    body = response.json()
    assert body["asset_id"] == "img-a"
    assert body["duration_seconds"] == 3.0
    assert body["segments"][0]["label"] == "a serene beach"
    assert body["chapters"][0]["title"] == "image"


def test_analysis_image_without_caption_falls_back(
    client: TestClient,
    fake_storage: FakeStorage,
    fake_qdrant: FakeQdrant,
    fake_provider: FakeProvider,
    stub_gemini: None,
    png_bytes: bytes,
) -> None:
    s3_key = "assets/img-empty.jpg"
    fake_storage.objects[s3_key] = png_bytes
    register_asset(
        AssetRecord(
            asset_id="img-empty",
            filename="img.jpg",
            s3_key=s3_key,
            size_bytes=len(png_bytes),
            content_type="image/jpeg",
            kind="image",
        )
    )
    fake_qdrant.set_scroll_points([])

    response = client.post("/analysis", json={"asset_id": "img-empty"})
    assert response.status_code == 200
    body = response.json()
    assert body["segments"][0]["label"] == "image"


def test_analysis_404_for_missing_asset(
    client: TestClient,
    fake_provider: FakeProvider,
    stub_gemini: None,
) -> None:
    response = client.post("/analysis", json={"asset_id": "ghost"})
    assert response.status_code == 404
