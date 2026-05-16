"""Smoke tests for the /health endpoint."""

from fastapi.testclient import TestClient

from app.main import app


def test_health_ok() -> None:
    """GET /health returns 200 with the expected shape."""
    client = TestClient(app)
    response = client.get("/health")
    assert response.status_code == 200

    body = response.json()
    assert body["status"] == "ok"
    assert body["service"] == "frameos-backend"
    assert "env" in body
    assert "version" in body


def test_root_banner() -> None:
    """GET / returns the service banner."""
    client = TestClient(app)
    response = client.get("/")
    assert response.status_code == 200
    assert response.json()["service"] == "frameos-backend"
