from __future__ import annotations

from typing import Any
from unittest.mock import MagicMock

import pytest
from fastapi.testclient import TestClient

from app.core.registry import AssetRecord, register_asset
from app.models.timeline import (
    Caption,
    Clip,
    ClipTransform,
    Timeline,
    TimelineMetadata,
    Track,
)
from tests.conftest import FakeProvider, FakeQdrant


def _make_transcript_point(start: float, end: float, text: str) -> Any:
    return MagicMock(
        payload={
            "kind": "transcript",
            "timestamp": start,
            "end": end,
            "text": text,
        }
    )


def _register_video(asset_id: str, duration: float | None = None) -> None:
    register_asset(
        AssetRecord(
            asset_id=asset_id,
            filename=f"{asset_id}.mp4",
            s3_key=f"assets/{asset_id}.mp4",
            size_bytes=1024,
            content_type="video/mp4",
            kind="video",
            duration_seconds=duration,
        )
    )


def test_viral_hook_returns_window_with_caption(
    client: TestClient,
    fake_qdrant: FakeQdrant,
    fake_provider: FakeProvider,
    stub_gemini: None,
) -> None:
    _register_video("vh1")
    fake_qdrant.set_scroll_points(
        [
            _make_transcript_point(0.0, 3.0, "how do you secret this you know"),
            _make_transcript_point(3.0, 6.0, "this is the truth nobody told you"),
            _make_transcript_point(6.0, 12.0, "boring filler content here"),
            _make_transcript_point(12.0, 18.0, "more boring filler segments"),
            _make_transcript_point(18.0, 24.0, "wait this is the secret you must hear"),
        ]
    )

    response = client.post(
        "/auto/viral-hook",
        json={"asset_id": "vh1", "window_seconds": 10.0},
    )
    assert response.status_code == 200
    body = response.json()
    assert body["stubbed"] is False
    assert body["score"] > 0.0
    assert body["end_seconds"] > body["start_seconds"]
    track_kinds = {t["kind"] for t in body["timeline"]["tracks"]}
    assert "video" in track_kinds
    assert "captions" in track_kinds


def test_viral_hook_falls_back_when_no_transcript(
    client: TestClient,
    fake_qdrant: FakeQdrant,
    fake_provider: FakeProvider,
    stub_gemini: None,
) -> None:
    _register_video("vh2", duration=120.0)
    fake_qdrant.set_scroll_points([])

    response = client.post(
        "/auto/viral-hook",
        json={"asset_id": "vh2", "window_seconds": 30.0},
    )
    assert response.status_code == 200
    body = response.json()
    assert body["stubbed"] is True
    assert "no transcript" in body["reason"]
    assert body["start_seconds"] == pytest.approx(45.0)
    assert body["end_seconds"] == pytest.approx(75.0)


def test_viral_hook_missing_asset_returns_404(
    client: TestClient,
    fake_provider: FakeProvider,
    fake_qdrant: FakeQdrant,
    stub_gemini: None,
) -> None:
    response = client.post(
        "/auto/viral-hook",
        json={"asset_id": "ghost", "window_seconds": 10.0},
    )
    assert response.status_code == 404


def test_remove_silences_no_transcript_passthrough(
    client: TestClient,
    fake_qdrant: FakeQdrant,
    fake_provider: FakeProvider,
    stub_gemini: None,
) -> None:
    _register_video("rs1")
    fake_qdrant.set_scroll_points([])

    timeline = Timeline(
        duration=10.0,
        tracks=[
            Track(
                kind="video",
                clips=[
                    Clip(
                        id="c0",
                        source="rs1",
                        **{"in": 0.0, "out": 10.0},
                        start=0.0,
                    )
                ],
            )
        ],
    )
    payload = {
        "asset_id": "rs1",
        "timeline": timeline.model_dump(by_alias=True),
        "keep_ms": 200,
        "threshold_ms": 350,
    }
    response = client.post("/auto/remove-silences", json=payload)
    assert response.status_code == 200
    body = response.json()
    assert body["stubbed"] is True
    assert body["removed_seconds"] == 0.0
    assert body["num_silences"] == 0


def test_remove_silences_trims_gap_and_shifts_captions(
    client: TestClient,
    fake_qdrant: FakeQdrant,
    fake_provider: FakeProvider,
    stub_gemini: None,
) -> None:
    _register_video("rs2")
    fake_qdrant.set_scroll_points(
        [
            _make_transcript_point(0.0, 2.0, "hello there"),
            _make_transcript_point(5.0, 7.0, "after the silence"),
        ]
    )

    timeline = Timeline(
        duration=10.0,
        tracks=[
            Track(
                kind="video",
                clips=[
                    Clip(
                        id="c0",
                        source="rs2",
                        **{"in": 0.0, "out": 10.0},
                        start=0.0,
                    )
                ],
            ),
            Track(
                kind="captions",
                captions=[
                    Caption(text="hello there", start=0.0, end=2.0, style="default"),
                    Caption(text="after the silence", start=5.0, end=7.0, style="default"),
                ],
            ),
        ],
    )
    payload = {
        "asset_id": "rs2",
        "timeline": timeline.model_dump(by_alias=True),
        "keep_ms": 200,
        "threshold_ms": 350,
    }
    response = client.post("/auto/remove-silences", json=payload)
    assert response.status_code == 200
    body = response.json()
    assert body["stubbed"] is False
    assert body["num_silences"] >= 1
    assert body["removed_seconds"] > 0.0
    assert body["timeline"]["duration"] < 10.0
    video_tracks = [t for t in body["timeline"]["tracks"] if t["kind"] == "video"]
    assert len(video_tracks) == 1
    video_clips = video_tracks[0]["clips"]
    assert len(video_clips) >= 2
    assert video_clips[0]["start"] == pytest.approx(0.0)


def test_reframe_sets_crop_track_face_and_zoom(
    client: TestClient,
    fake_provider: FakeProvider,
    stub_gemini: None,
) -> None:
    _register_video("rf1")

    timeline = Timeline(
        duration=5.0,
        tracks=[
            Track(
                kind="video",
                clips=[
                    Clip(
                        id="c0",
                        source="rf1",
                        **{"in": 0.0, "out": 5.0},
                        start=0.0,
                        transform=ClipTransform(crop="16:9", zoom=1.0),
                    )
                ],
            ),
            Track(
                kind="captions",
                captions=[Caption(text="hello", start=0.0, end=1.0, style="default")],
            ),
        ],
        metadata=TimelineMetadata(target_aspect="16:9"),
    )
    payload = {
        "asset_id": "rf1",
        "timeline": timeline.model_dump(by_alias=True),
        "target_aspect": "9:16",
    }
    response = client.post("/auto/reframe", json=payload)
    assert response.status_code == 200
    body = response.json()
    assert body["stubbed"] is False
    assert body["timeline"]["metadata"]["target_aspect"] == "9:16"
    video_track = next(t for t in body["timeline"]["tracks"] if t["kind"] == "video")
    transform = video_track["clips"][0]["transform"]
    assert transform["crop"] == "9:16"
    assert transform["track_face"] is True
    assert transform["zoom"] > 1.0
    captions_track = next(
        t for t in body["timeline"]["tracks"] if t["kind"] == "captions"
    )
    assert captions_track["captions"][0]["text"] == "hello"


def test_reframe_rejects_bad_aspect(
    client: TestClient,
    fake_provider: FakeProvider,
    stub_gemini: None,
) -> None:
    _register_video("rf2")
    timeline = Timeline(duration=1.0, tracks=[])
    payload = {
        "asset_id": "rf2",
        "timeline": timeline.model_dump(by_alias=True),
        "target_aspect": "21:9",
    }
    response = client.post("/auto/reframe", json=payload)
    assert response.status_code == 400


def test_chapters_short_transcript_returns_intro_only(
    client: TestClient,
    fake_qdrant: FakeQdrant,
    fake_provider: FakeProvider,
    stub_gemini: None,
    stub_embeddings: None,
) -> None:
    _register_video("ch1")
    fake_qdrant.set_scroll_points(
        [
            _make_transcript_point(0.0, 1.0, "intro line one"),
            _make_transcript_point(1.0, 2.0, "intro line two"),
        ]
    )

    response = client.post("/auto/chapters", json={"asset_id": "ch1"})
    assert response.status_code == 200
    body = response.json()
    assert body["stubbed"] is True
    assert len(body["markers"]) == 1
    assert body["markers"][0]["name"] == "Intro"
    assert body["markers"][0]["frame"] == 0
    assert len(body["chapters"]) == 1


def test_chapters_detects_boundaries_via_embeddings(
    client: TestClient,
    fake_qdrant: FakeQdrant,
    fake_provider: FakeProvider,
    stub_gemini: None,
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    _register_video("ch2")
    fake_qdrant.set_scroll_points(
        [
            _make_transcript_point(0.0, 4.0, "topic one alpha first thing now"),
            _make_transcript_point(4.0, 8.0, "topic one alpha continuing here"),
            _make_transcript_point(8.0, 12.0, "topic one alpha still alpha thing"),
            _make_transcript_point(12.0, 16.0, "totally different bravo subject here"),
            _make_transcript_point(16.0, 20.0, "bravo bravo continuing on bravo"),
            _make_transcript_point(20.0, 24.0, "bravo bravo continuing on bravo extra"),
            _make_transcript_point(24.0, 28.0, "another shift charlie subject world"),
        ]
    )

    text_to_vec: dict[str, list[float]] = {}
    vectors = [
        [1.0, 0.0, 0.0],
        [1.0, 0.05, 0.0],
        [1.0, 0.05, 0.0],
        [0.0, 1.0, 0.0],
        [0.0, 1.0, 0.05],
        [0.0, 1.0, 0.05],
        [0.0, 0.0, 1.0],
    ]
    texts = [
        "topic one alpha first thing now",
        "topic one alpha continuing here",
        "topic one alpha still alpha thing",
        "totally different bravo subject here",
        "bravo bravo continuing on bravo",
        "bravo bravo continuing on bravo extra",
        "another shift charlie subject world",
    ]
    for text, vec in zip(texts, vectors, strict=True):
        text_to_vec[text] = vec

    async def fake_embed_text(text: str) -> list[float]:
        return text_to_vec.get(text, [0.0, 0.0, 0.0])

    from app.api import auto as auto_api

    monkeypatch.setattr(auto_api.embeddings, "embed_text", fake_embed_text)

    response = client.post("/auto/chapters", json={"asset_id": "ch2"})
    assert response.status_code == 200
    body = response.json()
    assert body["stubbed"] is False
    assert len(body["markers"]) >= 2
    assert body["markers"][0]["name"] == "Intro"
    assert body["markers"][0]["frame"] == 0
    later = [m for m in body["markers"] if m["frame"] > 0]
    assert later
    for marker in later:
        assert marker["color"] in {"blue", "green", "yellow", "purple"}


def test_chapters_caps_at_twelve(
    client: TestClient,
    fake_qdrant: FakeQdrant,
    fake_provider: FakeProvider,
    stub_gemini: None,
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    _register_video("ch3")
    points = []
    for i in range(30):
        points.append(
            _make_transcript_point(
                float(i), float(i + 1), f"segment {i} unique tokens here"
            )
        )
    fake_qdrant.set_scroll_points(points)

    async def alternating_embed(text: str) -> list[float]:
        idx = int(text.split()[1])
        if idx % 2 == 0:
            return [1.0, 0.0]
        return [0.0, 1.0]

    from app.api import auto as auto_api

    monkeypatch.setattr(auto_api.embeddings, "embed_text", alternating_embed)

    response = client.post("/auto/chapters", json={"asset_id": "ch3"})
    assert response.status_code == 200
    body = response.json()
    assert len(body["markers"]) <= 12
    assert len(body["chapters"]) <= 12


def test_endpoints_404_for_missing_asset(
    client: TestClient,
    fake_provider: FakeProvider,
    stub_gemini: None,
) -> None:
    timeline = Timeline(duration=1.0, tracks=[])
    payload = {"asset_id": "ghost", "timeline": timeline.model_dump(by_alias=True)}

    r1 = client.post("/auto/remove-silences", json=payload)
    assert r1.status_code == 404

    r2 = client.post("/auto/reframe", json={**payload, "target_aspect": "9:16"})
    assert r2.status_code == 404

    r3 = client.post("/auto/chapters", json={"asset_id": "ghost"})
    assert r3.status_code == 404
