from fastapi.testclient import TestClient

from tests.conftest import FakeStorage


def test_upload_video_detects_kind(
    client: TestClient,
    fake_storage: FakeStorage,
    mp4_bytes: bytes,
) -> None:
    response = client.post(
        "/assets",
        files={"file": ("clip.mp4", mp4_bytes, "video/mp4")},
    )
    assert response.status_code == 201
    body = response.json()
    assert body["kind"] == "video"
    assert body["filename"] == "clip.mp4"
    assert body["content_type"] == "video/mp4"
    assert body["s3_key"].startswith("assets/")
    assert body["signed_url"].startswith("https://fake-storage.local/")
    assert body["s3_key"] in fake_storage.objects


def test_upload_audio_detects_kind(
    client: TestClient,
    fake_storage: FakeStorage,
    mp3_bytes: bytes,
) -> None:
    response = client.post(
        "/assets",
        files={"file": ("voice.mp3", mp3_bytes, "audio/mpeg")},
    )
    assert response.status_code == 201
    body = response.json()
    assert body["kind"] == "audio"
    assert body["filename"] == "voice.mp3"


def test_upload_heic_converts_to_jpeg(
    client: TestClient,
    fake_storage: FakeStorage,
    heic_bytes: bytes,
    stub_heic_converter: None,
) -> None:
    response = client.post(
        "/assets",
        files={"file": ("photo.heic", heic_bytes, "image/heic")},
    )
    assert response.status_code == 201
    body = response.json()
    assert body["kind"] == "image"
    assert body["filename"].endswith(".jpg")
    assert body["content_type"] == "image/jpeg"


def test_upload_rejects_empty_body(
    client: TestClient,
    fake_storage: FakeStorage,
) -> None:
    response = client.post(
        "/assets",
        files={"file": ("empty.mp4", b"", "video/mp4")},
    )
    assert response.status_code == 400


def test_upload_with_unknown_project_id_404s(
    client: TestClient,
    fake_storage: FakeStorage,
    mp4_bytes: bytes,
) -> None:
    response = client.post(
        "/assets?project_id=ghost",
        files={"file": ("clip.mp4", mp4_bytes, "video/mp4")},
    )
    assert response.status_code == 404


def test_list_assets_returns_all(
    client: TestClient,
    fake_storage: FakeStorage,
    mp4_bytes: bytes,
) -> None:
    client.post("/assets", files={"file": ("a.mp4", mp4_bytes, "video/mp4")})
    client.post("/assets", files={"file": ("b.mp4", mp4_bytes, "video/mp4")})

    response = client.get("/assets")
    assert response.status_code == 200
    body = response.json()
    assert len(body) == 2


def test_list_assets_filters_by_project_id(
    client: TestClient,
    fake_storage: FakeStorage,
    mp4_bytes: bytes,
) -> None:
    proj = client.post("/projects", json={"name": "scoped"}).json()
    proj_id = proj["id"]

    client.post(
        f"/assets?project_id={proj_id}",
        files={"file": ("inside.mp4", mp4_bytes, "video/mp4")},
    )
    client.post("/assets", files={"file": ("outside.mp4", mp4_bytes, "video/mp4")})

    response = client.get(f"/assets?project_id={proj_id}")
    assert response.status_code == 200
    body = response.json()
    assert len(body) == 1
    assert body[0]["filename"] == "inside.mp4"
    assert body[0]["project_id"] == proj_id


def test_get_asset_summary_404_for_unknown(
    client: TestClient,
    fake_storage: FakeStorage,
) -> None:
    response = client.get("/assets/does-not-exist")
    assert response.status_code == 404
