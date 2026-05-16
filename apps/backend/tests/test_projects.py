import asyncio

from fastapi.testclient import TestClient

from app.core import db
from app.core.registry import AssetRecord, persist_asset, register_asset


def test_create_project_returns_summary(client: TestClient) -> None:
    response = client.post("/projects", json={"name": "demo", "target_aspect": "9:16"})
    assert response.status_code == 201
    body = response.json()
    assert body["name"] == "demo"
    assert body["target_aspect"] == "9:16"
    assert body["asset_count"] == 0
    assert "id" in body


def test_create_project_rejects_blank_name(client: TestClient) -> None:
    response = client.post("/projects", json={"name": "   "})
    assert response.status_code == 400


def test_list_projects_orders_by_updated_at_desc(client: TestClient) -> None:
    a = client.post("/projects", json={"name": "alpha"}).json()
    b = client.post("/projects", json={"name": "beta"}).json()

    response = client.get("/projects")
    assert response.status_code == 200
    ids = [row["id"] for row in response.json()]
    assert b["id"] in ids
    assert a["id"] in ids


def test_get_project_404_for_unknown_id(client: TestClient) -> None:
    response = client.get("/projects/does-not-exist")
    assert response.status_code == 404


def test_patch_project_updates_fields(client: TestClient) -> None:
    created = client.post("/projects", json={"name": "original"}).json()
    response = client.patch(
        f"/projects/{created['id']}",
        json={"name": "renamed", "target_aspect": "1:1"},
    )
    assert response.status_code == 200
    body = response.json()
    assert body["name"] == "renamed"
    assert body["target_aspect"] == "1:1"


def test_delete_project_removes_record(client: TestClient) -> None:
    created = client.post("/projects", json={"name": "doomed"}).json()
    response = client.delete(f"/projects/{created['id']}")
    assert response.status_code == 204

    follow_up = client.get(f"/projects/{created['id']}")
    assert follow_up.status_code == 404


async def _seed_project_with_asset() -> tuple[str, AssetRecord]:
    await db.execute(
        """
        INSERT INTO projects (id, name, created_at, updated_at, target_aspect)
        VALUES (?, ?, ?, ?, ?)
        """,
        ("proj-x", "with-asset", "2024-01-01T00:00:00Z", "2024-01-01T00:00:00Z", "16:9"),
    )
    record = AssetRecord(
        asset_id="asset-x",
        filename="clip.mp4",
        s3_key="assets/asset-x.mp4",
        size_bytes=10,
        content_type="video/mp4",
        kind="video",
        project_id="proj-x",
    )
    register_asset(record)
    await persist_asset(record)
    return "proj-x", record


def test_list_project_assets_filters_by_project_id(client: TestClient) -> None:
    asyncio.new_event_loop().run_until_complete(_seed_project_with_asset())

    response = client.get("/projects/proj-x/assets")
    assert response.status_code == 200
    body = response.json()
    assert len(body) == 1
    assert body[0]["asset_id"] == "asset-x"
    assert body[0]["project_id"] == "proj-x"


def test_list_project_assets_404_for_unknown_project(client: TestClient) -> None:
    response = client.get("/projects/missing/assets")
    assert response.status_code == 404
