from fastapi.testclient import TestClient

from app.core import db
from app.core.registry import AssetRecord, register_asset
from tests.conftest import FakeStorage


def _make_timeline_dict() -> dict[str, object]:
    return {
        "duration": 6.0,
        "tracks": [
            {
                "kind": "video",
                "clips": [
                    {
                        "id": "c0",
                        "source": "src",
                        "in": 0.0,
                        "out": 3.0,
                        "start": 0.0,
                        "transform": {"crop": "16:9", "zoom": 1.0, "track_face": False},
                    },
                    {
                        "id": "c1",
                        "source": "src",
                        "in": 4.0,
                        "out": 7.0,
                        "start": 3.0,
                        "transform": {"crop": "16:9", "zoom": 1.0, "track_face": False},
                    },
                ],
            },
            {
                "kind": "captions",
                "captions": [
                    {"text": "hello", "start": 0.0, "end": 1.5, "style": "viral"},
                ],
            },
        ],
        "metadata": {
            "target_aspect": "16:9",
            "target_duration": 6.0,
            "virality_score": 80.0,
        },
    }


def test_export_returns_signed_url_and_persists_record(
    client: TestClient,
    fake_storage: FakeStorage,
    stub_ffmpeg: object,
    mp4_bytes: bytes,
) -> None:
    s3_key = "assets/src.mp4"
    fake_storage.objects[s3_key] = mp4_bytes
    register_asset(
        AssetRecord(
            asset_id="src",
            filename="src.mp4",
            s3_key=s3_key,
            size_bytes=len(mp4_bytes),
            content_type="video/mp4",
            kind="video",
        )
    )

    response = client.post(
        "/export",
        json={"asset_id": "src", "timeline": _make_timeline_dict()},
    )
    assert response.status_code == 200
    body = response.json()
    assert body["clip_count"] == 2
    assert body["caption_count"] == 1
    assert body["duration_seconds"] == 6.0
    assert body["signed_url"].startswith("https://fake-storage.local/")
    assert body["output_key"].startswith("exports/")
    assert body["export_asset_id"] is not None

    assert body["output_key"] in fake_storage.objects


def test_export_400_when_no_video_clips(
    client: TestClient,
    fake_storage: FakeStorage,
    stub_ffmpeg: object,
    mp4_bytes: bytes,
) -> None:
    s3_key = "assets/src-empty.mp4"
    fake_storage.objects[s3_key] = mp4_bytes
    register_asset(
        AssetRecord(
            asset_id="src-empty",
            filename="src.mp4",
            s3_key=s3_key,
            size_bytes=len(mp4_bytes),
            content_type="video/mp4",
            kind="video",
        )
    )
    timeline = _make_timeline_dict()
    timeline["tracks"] = [
        t for t in timeline["tracks"] if t["kind"] != "video"  # type: ignore[index,union-attr]
    ]
    response = client.post(
        "/export",
        json={"asset_id": "src-empty", "timeline": timeline},
    )
    assert response.status_code == 400


def test_export_404_for_missing_asset(client: TestClient, stub_ffmpeg: object) -> None:
    response = client.post(
        "/export",
        json={"asset_id": "ghost", "timeline": _make_timeline_dict()},
    )
    assert response.status_code == 404


def test_export_persists_to_assets_table(
    client: TestClient,
    fake_storage: FakeStorage,
    stub_ffmpeg: object,
    mp4_bytes: bytes,
) -> None:
    import asyncio

    s3_key = "assets/src2.mp4"
    fake_storage.objects[s3_key] = mp4_bytes
    register_asset(
        AssetRecord(
            asset_id="src2",
            filename="src2.mp4",
            s3_key=s3_key,
            size_bytes=len(mp4_bytes),
            content_type="video/mp4",
            kind="video",
        )
    )

    response = client.post(
        "/export",
        json={"asset_id": "src2", "timeline": _make_timeline_dict()},
    )
    assert response.status_code == 200
    export_id = response.json()["export_asset_id"]

    async def check() -> object:
        return await db.fetch_one("SELECT id, kind FROM assets WHERE id = ?", (export_id,))

    row = asyncio.new_event_loop().run_until_complete(check())
    assert row is not None
    assert row["kind"] == "video"
