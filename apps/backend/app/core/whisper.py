import asyncio
from dataclasses import dataclass

from faster_whisper import WhisperModel

from app.core.settings import settings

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


def _transcribe_sync(path: str) -> TranscriptionResult:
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
    return await asyncio.to_thread(_transcribe_sync, path)
