import pytest

from app.core.media_kind import detect_kind, is_heic


@pytest.mark.parametrize(
    ("filename", "content_type", "expected"),
    [
        ("clip.mp4", "video/mp4", "video"),
        ("scene.MOV", None, "video"),
        ("anim.webm", "video/webm", "video"),
        ("photo.jpg", "image/jpeg", "image"),
        ("photo.HEIC", "image/heic", "image"),
        ("vector.png", "image/png", "image"),
        ("song.mp3", "audio/mpeg", "audio"),
        ("voice.wav", "audio/wav", "audio"),
        ("voice.m4a", None, "audio"),
        ("unknown.bin", "video/mp4", "video"),
        ("unknown.bin", "image/jpeg", "image"),
        ("unknown.bin", "audio/wav", "audio"),
        ("unknown.bin", None, "video"),
    ],
)
def test_detect_kind_matrix(filename: str, content_type: str | None, expected: str) -> None:
    assert detect_kind(filename, content_type) == expected


@pytest.mark.parametrize(
    ("filename", "content_type", "expected"),
    [
        ("photo.heic", None, True),
        ("photo.HEIF", None, True),
        ("photo.jpg", "image/heic", True),
        ("photo.jpg", "image/jpeg", False),
        ("photo.png", None, False),
    ],
)
def test_is_heic(filename: str, content_type: str | None, expected: bool) -> None:
    assert is_heic(filename, content_type) is expected
