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


def _seconds_to_srt(seconds: float) -> str:
    total_ms = int(round(max(0.0, seconds) * 1000))
    h, rem = divmod(total_ms, 3_600_000)
    m, rem = divmod(rem, 60_000)
    s, ms = divmod(rem, 1000)
    return f"{h:02d}:{m:02d}:{s:02d},{ms:03d}"


def captions_to_srt(captions: list[tuple[float, float, str]]) -> str:
    lines: list[str] = []
    for i, (start, end, text) in enumerate(captions, 1):
        lines.append(str(i))
        lines.append(f"{_seconds_to_srt(start)} --> {_seconds_to_srt(end)}")
        lines.append(text)
        lines.append("")
    return "\n".join(lines)


def trim_and_concat(
    source_path: str,
    clips: list[tuple[float, float]],
    output_path: str,
    width: int = 1280,
    height: int = 720,
    fps: int = 30,
    captions: list[tuple[float, float, str]] | None = None,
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

    concat_path = output_path
    if captions:
        concat_path = str(Path(tmpdir) / "concat.mp4")

    (
        ffmpeg.input(str(concat_list), format="concat", safe=0)
        .output(concat_path, c="copy", movflags="+faststart")
        .overwrite_output()
        .run(quiet=True)
    )

    if captions:
        srt_path = Path(tmpdir) / "captions.srt"
        srt_path.write_text(captions_to_srt(captions))
        srt_escaped = str(srt_path).replace(":", r"\:").replace(",", r"\,")
        (
            ffmpeg.input(concat_path)
            .output(
                output_path,
                vf=(
                    f"subtitles='{srt_escaped}':force_style="
                    "'FontName=Inter,FontSize=18,PrimaryColour=&H00FFFFFF,"
                    "OutlineColour=&H80000000,BorderStyle=3,Outline=2,Shadow=0,"
                    "MarginV=40,Alignment=2'"
                ),
                vcodec="libx264",
                acodec="copy",
                preset="ultrafast",
                pix_fmt="yuv420p",
                movflags="+faststart",
            )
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
    captions: list[tuple[float, float, str]] | None = None,
) -> str:
    return await asyncio.to_thread(
        trim_and_concat,
        source_path,
        clips,
        output_path,
        width,
        height,
        fps,
        captions,
    )
