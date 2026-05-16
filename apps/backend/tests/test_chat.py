import json

from fastapi.testclient import TestClient

from tests.conftest import FakeProvider


def _parse_sse(text: str) -> list[dict[str, str]]:
    events: list[dict[str, str]] = []
    current: dict[str, str] = {}
    for line in text.splitlines():
        if not line:
            if current:
                events.append(current)
                current = {}
            continue
        if line.startswith("event:"):
            current["event"] = line.split(":", 1)[1].strip()
        elif line.startswith("data:"):
            current["data"] = line.split(":", 1)[1].strip()
    if current:
        events.append(current)
    return events


def test_chat_streams_provider_then_deltas_then_done(
    client: TestClient,
    fake_provider: FakeProvider,
) -> None:
    response = client.post(
        "/chat",
        json={"messages": [{"role": "user", "content": "hi"}]},
    )
    assert response.status_code == 200
    events = _parse_sse(response.text)

    assert events[0]["event"] == "provider"
    provider_data = json.loads(events[0]["data"])
    assert provider_data["name"] == "gemini"

    delta_payloads = [
        json.loads(e["data"]) for e in events[1:] if "data" in e and "event" not in e
    ]
    text_deltas = [p for p in delta_payloads if p.get("type") == "text-delta"]
    assert len(text_deltas) == len(fake_provider.deltas)
    assert "".join(p["delta"] for p in text_deltas) == "".join(fake_provider.deltas)

    done = next((p for p in delta_payloads if p.get("type") == "done"), None)
    assert done is not None


def test_chat_includes_timeline_in_system_when_provided(
    client: TestClient,
    fake_provider: FakeProvider,
) -> None:
    timeline = {"duration": 10.0, "tracks": []}
    response = client.post(
        "/chat",
        json={
            "messages": [{"role": "user", "content": "hi"}],
            "timeline": timeline,
        },
    )
    assert response.status_code == 200

    assert len(fake_provider.chat_calls) == 1
    system_message = fake_provider.chat_calls[0]["messages"][0]
    assert system_message.role == "system"
    assert "Current timeline JSON" in system_message.content


def test_chat_includes_asset_id_in_system_when_provided(
    client: TestClient,
    fake_provider: FakeProvider,
) -> None:
    response = client.post(
        "/chat",
        json={
            "messages": [{"role": "user", "content": "hi"}],
            "asset_id": "asset-xyz",
        },
    )
    assert response.status_code == 200
    system_content = fake_provider.chat_calls[0]["messages"][0].content
    assert "Active asset_id: asset-xyz" in system_content


def test_chat_aggregates_project_context_into_system_prompt(
    client: TestClient,
    fake_provider: FakeProvider,
    fake_qdrant: object,
) -> None:
    from app.core.registry import AssetRecord, register_asset

    register_asset(
        AssetRecord(
            asset_id="asset-ctx",
            filename="ctx.mp4",
            s3_key="assets/asset-ctx.mp4",
            size_bytes=10,
            content_type="video/mp4",
            kind="video",
            project_id="proj-ctx",
            created_at="2024-01-01T00:00:00Z",
        )
    )

    response = client.post(
        "/chat",
        json={
            "messages": [{"role": "user", "content": "hi"}],
            "project_id": "proj-ctx",
        },
    )
    assert response.status_code == 200
    system_content = fake_provider.chat_calls[0]["messages"][0].content
    assert "Project assets" in system_content
    assert "asset-ctx" in system_content
