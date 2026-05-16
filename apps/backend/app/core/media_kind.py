from pathlib import Path
from typing import Literal

MediaKind = Literal["video", "image", "audio"]

_IMAGE_EXTS = frozenset(
    {"jpg", "jpeg", "png", "webp", "gif", "bmp", "tiff", "tif", "heic", "heif", "avif"}
)
_VIDEO_EXTS = frozenset(
    {"mp4", "mov", "m4v", "webm", "mkv", "avi", "flv", "wmv", "mpeg", "mpg", "3gp"}
)
_AUDIO_EXTS = frozenset({"mp3", "wav", "m4a", "aac", "flac", "ogg", "opus", "wma"})
_HEIC_EXTS = frozenset({"heic", "heif"})


def detect_kind(filename: str, content_type: str | None = None) -> MediaKind:
    ext = Path(filename).suffix.lstrip(".").lower()
    if ext in _IMAGE_EXTS:
        return "image"
    if ext in _VIDEO_EXTS:
        return "video"
    if ext in _AUDIO_EXTS:
        return "audio"
    ct = (content_type or "").lower()
    if ct.startswith("image/"):
        return "image"
    if ct.startswith("video/"):
        return "video"
    if ct.startswith("audio/"):
        return "audio"
    return "video"


def is_heic(filename: str, content_type: str | None = None) -> bool:
    ext = Path(filename).suffix.lstrip(".").lower()
    if ext in _HEIC_EXTS:
        return True
    ct = (content_type or "").lower()
    return ct in ("image/heic", "image/heif", "image/heic-sequence")
