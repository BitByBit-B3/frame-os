import asyncio
from dataclasses import dataclass

import av
import structlog
from faster_whisper import WhisperModel

from app.core.settings import settings

log = structlog.get_logger()
_model: WhisperModel | None = None


def _get_model() -> WhisperModel:
    global _model
    if _model is None:
        _model = WhisperModel(
            settings.whisper_model,
            device=settings.whisper_device,
            compute_type=settings.whisper_compute_type,
        )
    return _model


@dataclass(slots=True)
class Word:
    text: str
    start: float
    end: float


@dataclass(slots=True)
class TranscriptionResult:
    words: list[Word]
    language: str
    duration: float


def _has_audio_stream(path: str) -> bool:
    try:
        with av.open(path) as container:
            return any(s.type == "audio" for s in container.streams)
    except Exception as exc:  # noqa: BLE001
        log.warning("frameos.whisper.probe_failed", path=path, error=str(exc))
        return False


def _probe_duration(path: str) -> float:
    try:
        with av.open(path) as container:
            if container.duration is not None:
                return float(container.duration) / 1_000_000.0
    except Exception:  # noqa: BLE001
        pass
    return 0.0


def _transcribe_sync(path: str) -> TranscriptionResult:
    if not _has_audio_stream(path):
        log.info("frameos.whisper.no_audio_stream", path=path)
        return TranscriptionResult(words=[], language="", duration=_probe_duration(path))
    model = _get_model()
    segments_iter, info = model.transcribe(
        path,
        word_timestamps=True,
        vad_filter=True,
    )
    words: list[Word] = []
    for segment in segments_iter:
        if segment.words:
            for w in segment.words:
                words.append(Word(text=w.word.strip(), start=w.start, end=w.end))
    return TranscriptionResult(
        words=words,
        language=info.language,
        duration=info.duration,
    )


async def transcribe(path: str) -> TranscriptionResult:
    try:
        return await asyncio.to_thread(_transcribe_sync, path)
    except Exception as exc:  # noqa: BLE001
        log.warning("frameos.whisper.transcribe_failed", path=path, error=str(exc))
        return TranscriptionResult(words=[], language="", duration=_probe_duration(path))
