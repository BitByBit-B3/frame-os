from unittest.mock import AsyncMock

from fastapi.testclient import TestClient

from tests.conftest import FakeProvider, FakeStorage


def test_generate_image_returns_expected_shape(
    client: TestClient,
    fake_storage: FakeStorage,
    fake_provider: FakeProvider,
    stub_generation: dict[str, AsyncMock],
) -> None:
    response = client.post(
        "/generate/image",
        json={"prompt": "a misty forest", "width": 512, "height": 512},
    )
    assert response.status_code == 200
    body = response.json()
    assert body["prompt"] == "a misty forest"
    assert body["width"] == 512
    assert body["height"] == 512
    assert body["kind"] == "image"
    assert body["filename"].endswith(".png")
    assert body["s3_key"].startswith("assets/")
    assert body["signed_url"].startswith("https://fake-storage.local/")
    assert body["s3_key"] in fake_storage.objects
    stub_generation["image"].assert_awaited_once()


def test_generate_video_returns_expected_shape(
    client: TestClient,
    fake_storage: FakeStorage,
    fake_provider: FakeProvider,
    stub_generation: dict[str, AsyncMock],
) -> None:
    response = client.post(
        "/generate/video",
        json={"prompt": "ocean waves", "duration_seconds": 3.0},
    )
    assert response.status_code == 200
    body = response.json()
    assert body["prompt"] == "ocean waves"
    assert body["duration_seconds"] == 3.0
    assert body["kind"] == "video"
    assert body["filename"].endswith(".mp4")
    assert body["s3_key"] in fake_storage.objects
    stub_generation["video"].assert_awaited_once()


def test_generate_music_returns_expected_shape(
    client: TestClient,
    fake_storage: FakeStorage,
    fake_provider: FakeProvider,
    stub_generation: dict[str, AsyncMock],
) -> None:
    response = client.post(
        "/generate/music",
        json={"prompt": "lofi beat", "duration_seconds": 5.0},
    )
    assert response.status_code == 200
    body = response.json()
    assert body["prompt"] == "lofi beat"
    assert body["duration_seconds"] == 5.0
    assert body["kind"] == "audio"
    assert body["filename"].endswith(".wav")
    assert body["s3_key"] in fake_storage.objects
    stub_generation["music"].assert_awaited_once()
