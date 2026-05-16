import asyncio
import tempfile
from pathlib import Path

import ffmpeg


def probe_duration(path: str) -> float:
    info = ffmpeg.probe(path)
    for stream in info.get("streams", []):
        if stream.get("codec_type") == "video":
            dur = stream.get("duration") or info.get("format", {}).get("duration")
            if dur:
                return float(dur)
    return float(info.get("format", {}).get("duration", 0.0))


async def async_probe_duration(path: str) -> float:
    return await asyncio.to_thread(probe_duration, path)


def trim_and_concat(
    source_path: str,
    clips: list[tuple[float, float]],
    output_path: str,
    width: int = 1280,
    height: int = 720,
    fps: int = 30,
) -> str:
    if not clips:
        raise ValueError("at least one clip required")

    tmpdir = tempfile.mkdtemp(prefix="frameos-export-")
    parts: list[str] = []
    for i, (start, end) in enumerate(clips):
        part = str(Path(tmpdir) / f"part_{i:04d}.mp4")
        (
            ffmpeg.input(source_path, ss=start, to=end)
            .output(
                part,
                vcodec="libx264",
                acodec="aac",
                vf=f"scale={width}:{height}:force_original_aspect_ratio=decrease,pad={width}:{height}:(ow-iw)/2:(oh-ih)/2:black,fps={fps}",
                preset="ultrafast",
                pix_fmt="yuv420p",
                movflags="+faststart",
            )
            .overwrite_output()
            .run(quiet=True)
        )
        parts.append(part)

    concat_list = Path(tmpdir) / "concat.txt"
    concat_list.write_text("\n".join(f"file '{p}'" for p in parts))

    (
        ffmpeg.input(str(concat_list), format="concat", safe=0)
        .output(output_path, c="copy", movflags="+faststart")
        .overwrite_output()
        .run(quiet=True)
    )
    return output_path


async def async_trim_and_concat(
    source_path: str,
    clips: list[tuple[float, float]],
    output_path: str,
    width: int = 1280,
    height: int = 720,
    fps: int = 30,
) -> str:
    return await asyncio.to_thread(
        trim_and_concat, source_path, clips, output_path, width, height, fps
    )
