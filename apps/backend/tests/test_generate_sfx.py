from unittest.mock import AsyncMock

import pytest
from fastapi.testclient import TestClient

from tests.conftest import FakeProvider, FakeStorage


@pytest.fixture
def stub_sfx_generation(monkeypatch: pytest.MonkeyPatch) -> AsyncMock:
    sfx_mock = AsyncMock(return_value=b"FAKEBYTES")

    import app.api.generate_sfx as gen_sfx
    import app.core.generation as generation_mod

    monkeypatch.setattr(generation_mod, "generate_music_bytes", sfx_mock)
    monkeypatch.setattr(gen_sfx, "generate_music_bytes", sfx_mock)
    return sfx_mock


def test_generate_sfx_returns_expected_shape(
    client: TestClient,
    fake_storage: FakeStorage,
    fake_provider: FakeProvider,
    stub_sfx_generation: AsyncMock,
) -> None:
    response = client.post(
        "/generate/sfx",
        json={"prompt": "whoosh", "duration_seconds": 1.0},
    )
    assert response.status_code == 200
    body = response.json()
    assert body["prompt"] == "whoosh"
    assert body["duration_seconds"] == 1.0
    assert body["kind"] == "audio"
    assert body["filename"].endswith(".wav")
    assert body["s3_key"].startswith("assets/")
    assert body["signed_url"].startswith("https://fake-storage.local/")
    assert body["s3_key"] in fake_storage.objects
    assert fake_storage.objects[body["s3_key"]] == b"FAKEBYTES"
    stub_sfx_generation.assert_awaited_once()
    call_args = stub_sfx_generation.await_args
    assert call_args is not None
    assert "short sound effect, no melody: whoosh" in call_args.args[0]


def test_generate_sfx_clamps_duration_to_three_seconds(
    client: TestClient,
    fake_storage: FakeStorage,
    fake_provider: FakeProvider,
    stub_sfx_generation: AsyncMock,
) -> None:
    response = client.post(
        "/generate/sfx",
        json={"prompt": "boom", "duration_seconds": 10.0},
    )
    assert response.status_code == 200
    body = response.json()
    assert body["duration_seconds"] == 3.0
    call_args = stub_sfx_generation.await_args
    assert call_args is not None
    assert call_args.kwargs["duration_seconds"] == 3.0
