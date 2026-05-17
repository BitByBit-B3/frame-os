from __future__ import annotations

import asyncio
import io
from collections.abc import AsyncIterator, Iterator
from pathlib import Path
from typing import Any
from unittest.mock import AsyncMock, MagicMock

import pytest
from fastapi.testclient import TestClient

from app.core import db
from app.core.llm.base import ChatChunk, ChatMessage
from app.core.registry import _assets, _projects
from app.core.settings import settings
from app.main import app
from app.models.timeline import Timeline


@pytest.fixture(autouse=True)
def _isolate_state(tmp_path: Path, monkeypatch: pytest.MonkeyPatch) -> Iterator[None]:
    sqlite_file = tmp_path / "frameos-test.db"
    monkeypatch.setattr(settings, "sqlite_path", str(sqlite_file))
    db.reset_db_path_cache()

    loop = asyncio.new_event_loop()
    try:
        loop.run_until_complete(db.init_db())
    finally:
        loop.close()

    _assets.clear()
    _projects.clear()

    yield

    _assets.clear()
    _projects.clear()
    db.reset_db_path_cache()


@pytest.fixture
def client() -> TestClient:
    return TestClient(app)


class FakeStorage:
    def __init__(self) -> None:
        self.objects: dict[str, bytes] = {}
        self.content_types: dict[str, str] = {}
        self.ensure_called = 0

    async def ensure_bucket(self) -> None:
        self.ensure_called += 1

    async def put_object(
        self,
        key: str,
        body: bytes,
        content_type: str = "application/octet-stream",
    ) -> None:
        self.objects[key] = body
        self.content_types[key] = content_type

    async def get_object(self, key: str) -> bytes:
        if key not in self.objects:
            raise KeyError(key)
        return self.objects[key]

    async def presigned_url(self, key: str, expires: int = 900) -> str:
        return f"https://fake-storage.local/{key}?expires={expires}"

    def _client(self) -> Any:
        raise NotImplementedError


@pytest.fixture
def fake_storage(monkeypatch: pytest.MonkeyPatch) -> FakeStorage:
    fake = FakeStorage()
    import app.api.assets as assets_api
    import app.api.export as export_api
    import app.api.generate_image as gen_img_api
    import app.api.generate_music as gen_mus_api
    import app.api.generate_sfx as gen_sfx_api
    import app.api.generate_video as gen_vid_api
    import app.api.index_video as idx_api
    import app.api.transcribe as trans_api
    import app.core.storage as storage_mod
    from app import main as main_mod
    from app.api import analysis as analysis_api

    monkeypatch.setattr(storage_mod, "storage", fake)
    monkeypatch.setattr(assets_api, "storage", fake)
    monkeypatch.setattr(export_api, "storage", fake)
    monkeypatch.setattr(gen_img_api, "storage", fake)
    monkeypatch.setattr(gen_mus_api, "storage", fake)
    monkeypatch.setattr(gen_sfx_api, "storage", fake)
    monkeypatch.setattr(gen_vid_api, "storage", fake)
    monkeypatch.setattr(idx_api, "storage", fake)
    monkeypatch.setattr(trans_api, "storage", fake)
    monkeypatch.setattr(analysis_api, "storage", fake)
    monkeypatch.setattr(main_mod, "storage", fake)
    return fake


class FakeQdrant:
    def __init__(self) -> None:
        self.collections: list[str] = []
        self.points: list[Any] = []
        self.upsert_calls: list[dict[str, Any]] = []
        self.query_filters: list[Any] = []
        self.scroll_filters: list[Any] = []
        self._scroll_points: list[Any] = []
        self._query_points: list[Any] = []

    async def get_collections(self) -> Any:
        return MagicMock(
            collections=[MagicMock(name=c, **{"name": c}) for c in self.collections]
        )

    async def create_collection(self, collection_name: str, **_: Any) -> None:
        self.collections.append(collection_name)

    async def upsert(self, collection_name: str, points: list[Any], wait: bool = True) -> None:
        self.upsert_calls.append({"collection": collection_name, "points": points})
        self.points.extend(points)

    async def query_points(
        self,
        collection_name: str,
        query: list[float],
        query_filter: Any = None,
        limit: int = 10,
        with_payload: bool = True,
    ) -> Any:
        self.query_filters.append(query_filter)
        result = MagicMock()
        result.points = self._query_points
        return result

    async def scroll(
        self,
        collection_name: str,
        scroll_filter: Any = None,
        with_payload: bool = True,
        limit: int = 128,
        offset: Any = None,
    ) -> tuple[list[Any], Any]:
        self.scroll_filters.append(scroll_filter)
        return (self._scroll_points, None)

    def set_query_points(self, points: list[Any]) -> None:
        self._query_points = points

    def set_scroll_points(self, points: list[Any]) -> None:
        self._scroll_points = points


@pytest.fixture
def fake_qdrant(monkeypatch: pytest.MonkeyPatch) -> FakeQdrant:
    fake = FakeQdrant()
    import app.api.analysis as analysis_api
    import app.api.index_video as idx_api
    import app.api.search as search_api
    import app.core.project_context as pctx
    import app.core.qdrant as qdrant_mod
    import app.core.transcripts as transcripts_mod

    monkeypatch.setattr(qdrant_mod, "get_qdrant", lambda: fake)
    monkeypatch.setattr(search_api, "get_qdrant", lambda: fake)
    monkeypatch.setattr(idx_api, "get_qdrant", lambda: fake)
    monkeypatch.setattr(analysis_api, "get_qdrant", lambda: fake)
    monkeypatch.setattr(pctx, "get_qdrant", lambda: fake)
    monkeypatch.setattr(transcripts_mod, "get_qdrant", lambda: fake)

    async def _ensure(client: Any, name: str | None = None, vector_size: int = 768) -> None:
        target = name or settings.qdrant_collection
        if target not in client.collections:
            client.collections.append(target)

    monkeypatch.setattr(qdrant_mod, "ensure_collection", _ensure)
    monkeypatch.setattr(search_api, "ensure_collection", _ensure)
    monkeypatch.setattr(idx_api, "ensure_collection", _ensure)
    monkeypatch.setattr(pctx, "ensure_collection", _ensure)
    return fake


class FakeProvider:
    name = "gemini"
    supports_video = True

    def __init__(
        self,
        name: str = "gemini",
        deltas: list[str] | None = None,
        provider_name: str = "gemini",
    ) -> None:
        self.name = provider_name
        self.deltas = deltas or ["hello", " world"]
        self.chat_calls: list[dict[str, Any]] = []

    async def chat(
        self,
        messages: list[ChatMessage],
        model: str | None = None,
        stream: bool = True,
        tools: list[dict[str, Any]] | None = None,
    ) -> AsyncIterator[ChatChunk]:
        self.chat_calls.append({"messages": messages, "tools": tools})
        for d in self.deltas:
            yield ChatChunk(delta=d)
        yield ChatChunk(done=True)

    async def embed(self, text: str, model: str | None = None) -> Any:
        from app.core.llm.base import EmbedResult

        return EmbedResult(vector=[0.1] * 768, dim=768)

    async def describe_image(
        self,
        image_bytes: bytes,
        prompt: str,
        model: str | None = None,
    ) -> str:
        return "image description"

    async def is_healthy(self) -> bool:
        return True


@pytest.fixture
def fake_provider(monkeypatch: pytest.MonkeyPatch) -> FakeProvider:
    provider = FakeProvider()

    def get_provider_override(name: str | None = None) -> FakeProvider:
        return provider

    async def provider_from_header_override(x_llm_provider: str | None = None) -> FakeProvider:
        return provider

    from app.api import analysis as analysis_api
    from app.api import auto as auto_api
    from app.api import auto_edit as auto_edit_api
    from app.api import chat as chat_api
    from app.api import crew as crew_api
    from app.core.llm import factory as llm_factory

    monkeypatch.setattr(llm_factory, "get_provider", get_provider_override)
    monkeypatch.setattr(llm_factory, "provider_from_header", provider_from_header_override)
    monkeypatch.setattr(chat_api, "provider_from_header", provider_from_header_override)
    monkeypatch.setattr(crew_api, "provider_from_header", provider_from_header_override)
    monkeypatch.setattr(analysis_api, "provider_from_header", provider_from_header_override)
    monkeypatch.setattr(auto_edit_api, "provider_from_header", provider_from_header_override)
    monkeypatch.setattr(auto_api, "provider_from_header", provider_from_header_override)

    app.dependency_overrides[llm_factory.provider_from_header] = provider_from_header_override
    yield provider
    app.dependency_overrides.pop(llm_factory.provider_from_header, None)


@pytest.fixture
def png_bytes() -> bytes:
    from PIL import Image

    img = Image.new("RGB", (16, 16), color=(10, 20, 30))
    buf = io.BytesIO()
    img.save(buf, format="PNG")
    return buf.getvalue()


@pytest.fixture
def jpeg_bytes() -> bytes:
    from PIL import Image

    img = Image.new("RGB", (16, 16), color=(40, 50, 60))
    buf = io.BytesIO()
    img.save(buf, format="JPEG")
    return buf.getvalue()


@pytest.fixture
def heic_bytes(jpeg_bytes: bytes) -> bytes:
    return jpeg_bytes


@pytest.fixture
def mp3_bytes() -> bytes:
    return b"ID3\x04\x00\x00\x00\x00\x00\x00" + b"\x00" * 64


@pytest.fixture
def mp4_bytes() -> bytes:
    return (
        b"\x00\x00\x00\x18ftypmp42\x00\x00\x00\x00mp42isom"
        + b"\x00" * 64
    )


@pytest.fixture
def wav_bytes() -> bytes:
    return b"RIFF$\x00\x00\x00WAVEfmt " + b"\x00" * 32


@pytest.fixture
def empty_timeline() -> Timeline:
    return Timeline(duration=0.0, tracks=[])


@pytest.fixture
def stub_heic_converter(monkeypatch: pytest.MonkeyPatch, jpeg_bytes: bytes) -> None:
    async def fake_convert(input_bytes: bytes, quality: int = 92) -> bytes:
        return jpeg_bytes

    import app.api.assets as assets_api
    import app.core.image_processing as img_proc

    monkeypatch.setattr(img_proc, "convert_heic_to_jpeg", fake_convert)
    monkeypatch.setattr(assets_api, "convert_heic_to_jpeg", fake_convert)


@pytest.fixture
def stub_generation(monkeypatch: pytest.MonkeyPatch, png_bytes: bytes) -> dict[str, AsyncMock]:
    image_mock = AsyncMock(return_value=png_bytes)
    video_mock = AsyncMock(return_value=b"\x00\x00\x00\x18ftypmp42fakevideo")
    music_mock = AsyncMock(return_value=b"RIFF$\x00\x00\x00WAVEfakeaudio")

    import app.api.generate_image as gen_img
    import app.api.generate_music as gen_mus
    import app.api.generate_video as gen_vid
    import app.core.generation as generation_mod

    monkeypatch.setattr(generation_mod, "generate_image_bytes", image_mock)
    monkeypatch.setattr(generation_mod, "generate_video_bytes", video_mock)
    monkeypatch.setattr(generation_mod, "generate_music_bytes", music_mock)
    monkeypatch.setattr(gen_img, "generate_image_bytes", image_mock)
    monkeypatch.setattr(gen_vid, "generate_video_bytes", video_mock)
    monkeypatch.setattr(gen_mus, "generate_music_bytes", music_mock)
    return {"image": image_mock, "video": video_mock, "music": music_mock}


@pytest.fixture
def stub_ffmpeg(monkeypatch: pytest.MonkeyPatch) -> AsyncMock:
    async def fake_probe(path: str) -> float:
        return 60.0

    async def fake_trim(
        source_path: str,
        clips: list[tuple[float, float]],
        output_path: str,
        width: int = 1280,
        height: int = 720,
        fps: int = 30,
        captions: list[tuple[float, float, str]] | None = None,
        caption_styles: list[str] | None = None,
    ) -> str:
        Path(output_path).write_bytes(b"\x00\x00\x00\x18ftypmp42fakeexport" + b"\x00" * 32)
        return output_path

    import app.api.analysis as analysis_api
    import app.api.export as export_api
    import app.core.ffmpeg as ffmpeg_mod

    monkeypatch.setattr(ffmpeg_mod, "async_probe_duration", fake_probe)
    monkeypatch.setattr(ffmpeg_mod, "async_trim_and_concat", fake_trim)
    monkeypatch.setattr(analysis_api.ffmpeg_helper, "async_probe_duration", fake_probe)
    monkeypatch.setattr(export_api.ffmpeg_helper, "async_trim_and_concat", fake_trim)
    return AsyncMock()


@pytest.fixture
def stub_whisper(monkeypatch: pytest.MonkeyPatch) -> None:
    from app.core import whisper as whisper_mod

    async def fake_transcribe(path: str) -> whisper_mod.TranscriptionResult:
        words = [
            whisper_mod.Word(text="hello", start=0.0, end=0.5),
            whisper_mod.Word(text="world", start=0.5, end=1.0),
            whisper_mod.Word(text="testing", start=8.0, end=9.0),
        ]
        return whisper_mod.TranscriptionResult(words=words, language="en", duration=10.0)

    import app.api.index_video as idx_api
    import app.api.transcribe as trans_api

    monkeypatch.setattr(whisper_mod, "transcribe", fake_transcribe)
    monkeypatch.setattr(trans_api.whisper, "transcribe", fake_transcribe)
    monkeypatch.setattr(idx_api.whisper, "transcribe", fake_transcribe)


@pytest.fixture
def stub_embeddings(monkeypatch: pytest.MonkeyPatch) -> None:
    from app.core import embeddings as emb_mod

    async def fake_embed_text(text: str) -> list[float]:
        return [0.1] * 768

    async def fake_describe_frame(
        image_path: str,
        prompt: str | None = None,
        provider_name: str = "local",
    ) -> str:
        return "a bright outdoor scene with people"

    import app.api.index_video as idx_api
    import app.api.search as search_api

    monkeypatch.setattr(emb_mod, "embed_text", fake_embed_text)
    monkeypatch.setattr(emb_mod, "describe_frame", fake_describe_frame)
    monkeypatch.setattr(search_api.embeddings, "embed_text", fake_embed_text)
    monkeypatch.setattr(idx_api.embeddings, "embed_text", fake_embed_text)
    monkeypatch.setattr(idx_api.embeddings, "describe_frame", fake_describe_frame)


@pytest.fixture
def stub_frames(monkeypatch: pytest.MonkeyPatch, tmp_path: Path, png_bytes: bytes) -> None:
    frame_path = tmp_path / "frame.png"
    frame_path.write_bytes(png_bytes)

    async def fake_extract(
        source_path: str, interval_seconds: float = 5.0
    ) -> list[tuple[float, str]]:
        return [(0.0, str(frame_path)), (5.0, str(frame_path))]

    import app.api.index_video as idx_api

    monkeypatch.setattr(idx_api.frames, "async_extract_frames", fake_extract)


@pytest.fixture
def stub_gemini(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setattr(settings, "gemini_api_key", "")
