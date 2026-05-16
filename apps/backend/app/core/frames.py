import asyncio
import tempfile
from pathlib import Path

import ffmpeg


def extract_frames(source_path: str, interval_seconds: float = 5.0) -> list[tuple[float, str]]:
    tmpdir = tempfile.mkdtemp(prefix="frameos-frames-")
    out_pattern = str(Path(tmpdir) / "frame_%05d.jpg")
    fps = 1.0 / max(0.5, interval_seconds)
    (
        ffmpeg.input(source_path)
        .output(
            out_pattern,
            vf=f"fps={fps},scale=640:-2",
            q=4,
        )
        .overwrite_output()
        .run(quiet=True)
    )
    frame_files = sorted(Path(tmpdir).glob("frame_*.jpg"))
    out: list[tuple[float, str]] = []
    for i, path in enumerate(frame_files):
        timestamp = i * interval_seconds
        out.append((timestamp, str(path)))
    return out


async def async_extract_frames(
    source_path: str, interval_seconds: float = 5.0
) -> list[tuple[float, str]]:
    return await asyncio.to_thread(extract_frames, source_path, interval_seconds)
