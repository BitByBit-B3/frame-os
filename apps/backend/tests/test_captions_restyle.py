from __future__ import annotations

import json
from collections.abc import AsyncIterator
from typing import Any

import pytest
from fastapi.testclient import TestClient

from app.core.llm.base import ChatChunk, ChatMessage
from tests.conftest import FakeProvider


def _make_response(rows: list[dict[str, object]]) -> str:
    return json.dumps(rows, ensure_ascii=False)


def _captions_payload() -> list[dict[str, object]]:
    return [
        {"text": "hello world", "start": 0.0, "end": 1.5, "style": "default"},
        {"text": "this is a longer caption", "start": 1.5, "end": 4.0, "style": "default"},
        {"text": "final line here", "start": 4.0, "end": 6.0, "style": "default"},
    ]


def test_restyle_captions_returns_edited_text(
    client: TestClient,
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    response_json = _make_response(
        [
            {"idx": 0, "text": "HELLO WORLD!"},
            {"idx": 1, "text": "LONGER CAPTION!"},
            {"idx": 2, "text": "FINAL LINE!"},
        ]
    )
    provider = FakeProvider(provider_name="local", deltas=[response_json])

    from app.api import captions as captions_api

    def get_provider_override(name: str | None = None) -> FakeProvider:
        return provider

    monkeypatch.setattr(captions_api, "get_provider", get_provider_override)

    payload = {"captions": _captions_payload(), "style": "mrbeast"}
    res = client.post("/captions/restyle", json=payload)
    assert res.status_code == 200
    body = res.json()
    assert body["stubbed"] is False
    assert len(body["captions"]) == 3
    assert body["captions"][0]["text"] == "HELLO WORLD!"
    assert body["captions"][1]["text"] == "LONGER CAPTION!"
    assert body["captions"][2]["text"] == "FINAL LINE!"
    assert body["captions"][0]["start"] == 0.0
    assert body["captions"][0]["end"] == 1.5


def test_restyle_captions_stubs_on_garbage(
    client: TestClient,
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    provider = FakeProvider(provider_name="local", deltas=["not json at all just words"])

    from app.api import captions as captions_api

    def get_provider_override(name: str | None = None) -> FakeProvider:
        return provider

    monkeypatch.setattr(captions_api, "get_provider", get_provider_override)

    payload = {"captions": _captions_payload(), "style": "viral"}
    res = client.post("/captions/restyle", json=payload)
    assert res.status_code == 200
    body = res.json()
    assert body["stubbed"] is True
    assert body["captions"][0]["text"] == "hello world"


def test_restyle_captions_stubs_on_provider_error(
    client: TestClient,
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    class ExplodingProvider:
        name = "local"
        supports_video = False

        async def chat(
            self,
            messages: list[ChatMessage],
            model: str | None = None,
            stream: bool = True,
            tools: list[dict[str, Any]] | None = None,
        ) -> AsyncIterator[ChatChunk]:
            raise RuntimeError("ollama unavailable")
            yield ChatChunk(done=True)

        async def embed(self, text: str, model: str | None = None) -> Any:
            return None

        async def describe_image(
            self, image_bytes: bytes, prompt: str, model: str | None = None
        ) -> str:
            return ""

        async def is_healthy(self) -> bool:
            return False

    provider = ExplodingProvider()

    from app.api import captions as captions_api

    def get_provider_override(name: str | None = None) -> ExplodingProvider:
        return provider

    monkeypatch.setattr(captions_api, "get_provider", get_provider_override)

    payload = {"captions": _captions_payload(), "style": "minimal"}
    res = client.post("/captions/restyle", json=payload)
    assert res.status_code == 200
    body = res.json()
    assert body["stubbed"] is True
    assert body["captions"][0]["text"] == "hello world"


def test_restyle_captions_rejects_bad_style(client: TestClient) -> None:
    payload = {"captions": _captions_payload(), "style": "nonsense"}
    res = client.post("/captions/restyle", json=payload)
    assert res.status_code == 422


def test_restyle_captions_empty_list(
    client: TestClient,
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    provider = FakeProvider(provider_name="local", deltas=["[]"])

    from app.api import captions as captions_api

    def get_provider_override(name: str | None = None) -> FakeProvider:
        return provider

    monkeypatch.setattr(captions_api, "get_provider", get_provider_override)

    payload: dict[str, object] = {"captions": [], "style": "casual"}
    res = client.post("/captions/restyle", json=payload)
    assert res.status_code == 200
    body = res.json()
    assert body["captions"] == []
    assert body["stubbed"] is False
