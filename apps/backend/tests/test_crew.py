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


def test_crew_emits_provider_then_planner_then_specialists(
    client: TestClient,
    fake_provider: FakeProvider,
) -> None:
    plan_payload = json.dumps(
        {
            "plan": [
                {"role": "editor", "goal": "trim c0 to 0-5s"},
                {"role": "captioner", "goal": "write a punchy hook"},
            ],
            "summary": "ok lets ship it",
        }
    )
    fake_provider.deltas = [plan_payload]

    response = client.post(
        "/crew",
        json={"messages": [{"role": "user", "content": "tighten this up"}]},
    )
    assert response.status_code == 200
    events = _parse_sse(response.text)
    event_types = [e.get("event") for e in events]

    assert event_types[0] == "provider"
    assert "agent-start" in event_types
    assert "agent-done" in event_types
    assert "crew-done" in event_types


def test_crew_planner_failure_results_in_crew_done(
    client: TestClient,
    fake_provider: FakeProvider,
) -> None:
    fake_provider.deltas = ["not even close to json"]
    response = client.post(
        "/crew",
        json={"messages": [{"role": "user", "content": "do something"}]},
    )
    assert response.status_code == 200
    events = _parse_sse(response.text)
    last = events[-1]
    assert last["event"] == "crew-done"


def test_crew_dispatches_editor_role(
    client: TestClient,
    fake_provider: FakeProvider,
) -> None:
    plan_payload = json.dumps(
        {
            "plan": [{"role": "editor", "goal": "trim c0"}],
            "summary": "single editor step",
        }
    )
    fake_provider.deltas = [plan_payload]

    response = client.post(
        "/crew",
        json={"messages": [{"role": "user", "content": "trim"}]},
    )
    assert response.status_code == 200
    events = _parse_sse(response.text)

    roles_started: list[str] = []
    for e in events:
        if e.get("event") == "agent-start":
            data = json.loads(e["data"])
            roles_started.append(data["role"])

    assert "planner" in roles_started
    assert "editor" in roles_started


def test_crew_role_for_returns_correct_role() -> None:
    from app.core.crew import CAPTIONER, EDITOR, PLANNER, role_for

    assert role_for("planner") is PLANNER
    assert role_for("editor") is EDITOR
    assert role_for("captioner") is CAPTIONER
    assert role_for("nonsense") is None
