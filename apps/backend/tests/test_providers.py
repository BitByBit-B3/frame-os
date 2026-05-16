from typing import Any

import pytest
from fastapi.testclient import TestClient

from app.core.llm import factory as llm_factory


def test_get_providers_returns_shape(
    client: TestClient,
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    class StubGemini:
        name = "gemini"
        supports_video = True

        async def is_healthy(self) -> bool:
            return True

    class StubLocal:
        name = "local"
        supports_video = False

        async def is_healthy(self) -> bool:
            return False

    def fake_get_provider(name: Any = None) -> Any:
        if name == "gemini":
            return StubGemini()
        return StubLocal()

    import app.api.providers as providers_api

    monkeypatch.setattr(providers_api, "get_provider", fake_get_provider)

    response = client.get("/providers")
    assert response.status_code == 200
    body = response.json()
    assert "default" in body
    assert "providers" in body
    names = {p["name"] for p in body["providers"]}
    assert names == {"gemini", "local"}

    gemini = next(p for p in body["providers"] if p["name"] == "gemini")
    assert gemini["available"] is True
    assert gemini["supports_video"] is True
    assert "text" in gemini["default_models"]
    assert "embed" in gemini["default_models"]
    assert "vision" in gemini["default_models"]

    local = next(p for p in body["providers"] if p["name"] == "local")
    assert local["available"] is False
    assert local["supports_video"] is False


def test_provider_from_header_rejects_unknown_value() -> None:
    import asyncio

    from fastapi import HTTPException

    async def run() -> None:
        with pytest.raises(HTTPException) as exc:
            await llm_factory.provider_from_header(x_llm_provider="anthropic")
        assert exc.value.status_code == 400

    asyncio.new_event_loop().run_until_complete(run())


def test_get_provider_dispatches_to_gemini_or_local(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    from app.core.settings import settings

    monkeypatch.setattr(settings, "gemini_api_key", "fake-key-for-test")

    gemini = llm_factory.get_provider("gemini")
    assert gemini.name == "gemini"
    assert gemini.supports_video is True

    local = llm_factory.get_provider("local")
    assert local.name == "local"
    assert local.supports_video is False


def test_get_provider_rejects_unknown_name() -> None:
    from fastapi import HTTPException

    with pytest.raises(HTTPException) as exc:
        llm_factory.get_provider("bogus")  # type: ignore[arg-type]
    assert exc.value.status_code == 400
