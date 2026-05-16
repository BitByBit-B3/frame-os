from unittest.mock import MagicMock

from fastapi.testclient import TestClient

from tests.conftest import FakeQdrant


def test_search_rejects_empty_query(
    client: TestClient,
    fake_qdrant: FakeQdrant,
    stub_embeddings: None,
) -> None:
    response = client.post("/search", json={"query": "   "})
    assert response.status_code == 400


def test_search_returns_hits_with_payload(
    client: TestClient,
    fake_qdrant: FakeQdrant,
    stub_embeddings: None,
) -> None:
    hit = MagicMock()
    hit.payload = {
        "asset_id": "asset-1",
        "project_id": "proj-1",
        "timestamp": 3.0,
        "end": 5.0,
        "kind": "transcript",
        "text": "hello world",
    }
    hit.score = 0.92
    fake_qdrant.set_query_points([hit])

    response = client.post("/search", json={"query": "hello"})
    assert response.status_code == 200
    body = response.json()
    assert body["query"] == "hello"
    assert len(body["hits"]) == 1
    assert body["hits"][0]["asset_id"] == "asset-1"
    assert body["hits"][0]["project_id"] == "proj-1"
    assert body["hits"][0]["kind"] == "transcript"
    assert body["hits"][0]["score"] == 0.92


def test_search_no_filter_when_no_scope(
    client: TestClient,
    fake_qdrant: FakeQdrant,
    stub_embeddings: None,
) -> None:
    fake_qdrant.set_query_points([])
    response = client.post("/search", json={"query": "hi"})
    assert response.status_code == 200
    assert fake_qdrant.query_filters == [None]


def test_search_applies_project_filter(
    client: TestClient,
    fake_qdrant: FakeQdrant,
    stub_embeddings: None,
) -> None:
    fake_qdrant.set_query_points([])
    response = client.post(
        "/search",
        json={"query": "hi", "project_id": "proj-42"},
    )
    assert response.status_code == 200
    assert len(fake_qdrant.query_filters) == 1
    qf = fake_qdrant.query_filters[0]
    assert qf is not None
    conditions = qf.must
    keys = {c.key for c in conditions}
    assert "project_id" in keys


def test_search_applies_both_asset_and_project_filter(
    client: TestClient,
    fake_qdrant: FakeQdrant,
    stub_embeddings: None,
) -> None:
    fake_qdrant.set_query_points([])
    response = client.post(
        "/search",
        json={"query": "hi", "project_id": "p", "asset_id": "a"},
    )
    assert response.status_code == 200
    qf = fake_qdrant.query_filters[0]
    assert qf is not None
    keys = {c.key for c in qf.must}
    assert keys == {"project_id", "asset_id"}
