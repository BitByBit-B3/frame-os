import asyncio
import shlex
import subprocess
import tempfile
from dataclasses import dataclass
from pathlib import Path
from typing import Any

import ffmpeg


def probe_duration(path: str) -> float:
    info = ffmpeg.probe(path)
    for stream in info.get("streams", []):
        if stream.get("codec_type") == "video":
            dur = stream.get("duration") or info.get("format", {}).get("duration")
            if dur:
                return float(dur)
    return float(info.get("format", {}).get("duration", 0.0))


def probe_has_audio(path: str) -> bool:
    try:
        info = ffmpeg.probe(path)
    except Exception:  # noqa: BLE001
        return False
    return any(s.get("codec_type") == "audio" for s in info.get("streams", []))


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


_CAPTION_STYLES: dict[str, str] = {
    "default": (
        "FontName=Inter,FontSize=18,PrimaryColour=&H00FFFFFF,"
        "OutlineColour=&H80000000,BorderStyle=3,Outline=2,Shadow=0,"
        "MarginV=40,Alignment=2"
    ),
    "highlight": (
        "FontName=Inter,FontSize=22,Bold=1,PrimaryColour=&H0000F0FF,"
        "OutlineColour=&H80000000,BorderStyle=3,Outline=3,Shadow=0,"
        "MarginV=48,Alignment=2"
    ),
    "viral": (
        "FontName=Inter,FontSize=26,Bold=1,PrimaryColour=&H00FFFFFF,"
        "OutlineColour=&H000000FF,BorderStyle=3,Outline=4,Shadow=0,"
        "MarginV=60,Alignment=2"
    ),
    "bg": (
        "FontName=Inter,FontSize=20,Bold=1,PrimaryColour=&H00FFFFFF,"
        "BackColour=&HB3000000,BorderStyle=4,Outline=0,Shadow=0,"
        "MarginV=46,Alignment=2"
    ),
}


_LUT_FILTERS: dict[str, str] = {
    "neutral": "",
    "teal-orange": "eq=saturation=1.20:contrast=1.10,hue=h=-6",
    "mono": "hue=s=0,eq=contrast=1.10",
    "warm": "eq=saturation=1.10:brightness=0.02,colorbalance=rs=0.10:gs=0.04:bs=-0.10",
    "cool": "eq=saturation=0.95:brightness=-0.02,colorbalance=rs=-0.10:gs=0.0:bs=0.10",
    "high-contrast": "eq=contrast=1.30:saturation=1.05",
}


def _color_grade_filter(color: dict[str, Any] | None) -> str:
    if not color:
        return ""

    parts: list[str] = []

    lut_name = color.get("lut") or "neutral"
    lut = _LUT_FILTERS.get(lut_name, "")
    if lut:
        parts.append(lut)

    gain = float(color.get("gain", 1.0))
    lift = float(color.get("lift", 1.0))
    exposure = float(color.get("exposure", 0.0))
    brightness = (exposure / 200.0) + (gain - 1.0) * 0.5 + (lift - 1.0) * 0.2

    gamma_raw = float(color.get("gamma", 1.0))
    contrast_pct = float(color.get("contrast", 0.0))
    highlights = float(color.get("highlights", 0.0))
    shadows = float(color.get("shadows", 0.0))
    contrast = 1.0 + (contrast_pct / 200.0) + (gamma_raw - 1.0) * 0.4 \
        + (highlights / 400.0) - (shadows / 400.0)
    contrast = max(0.1, contrast)

    sat_pct = float(color.get("saturation", 0.0))
    vib_pct = float(color.get("vibrance", 0.0))
    saturation = max(0.0, 1.0 + (sat_pct / 100.0) + (vib_pct / 200.0))

    gamma = max(0.1, gamma_raw)

    eq_terms: list[str] = []
    if abs(brightness) > 1e-3:
        eq_terms.append(f"brightness={brightness:.4f}")
    if abs(contrast - 1.0) > 1e-3:
        eq_terms.append(f"contrast={contrast:.4f}")
    if abs(saturation - 1.0) > 1e-3:
        eq_terms.append(f"saturation={saturation:.4f}")
    if abs(gamma - 1.0) > 1e-3:
        eq_terms.append(f"gamma={gamma:.4f}")
    if eq_terms:
        parts.append("eq=" + ":".join(eq_terms))

    temp = float(color.get("temp", 0.0))
    tint = float(color.get("tint", 0.0))
    hue_deg = (temp / 50.0) + (tint / 4.0)
    if abs(hue_deg) > 0.01:
        parts.append(f"hue=h={hue_deg:.3f}")

    return ",".join(parts)


@dataclass
class ClipSpec:
    in_seconds: float
    out_seconds: float
    speed: float = 1.0
    opacity: float = 1.0
    volume: float = 1.0
    color: dict[str, Any] | None = None
    transition_in: str | None = None
    transition_out: str | None = None

    @property
    def src_duration(self) -> float:
        return max(0.0, float(self.out_seconds) - float(self.in_seconds))

    @property
    def output_duration(self) -> float:
        speed = self.speed if self.speed and self.speed > 0 else 1.0
        return self.src_duration / speed


@dataclass
class RenderOptions:
    width: int = 1280
    height: int = 720
    fps: int = 30
    captions: list[tuple[float, float, str]] | None = None
    caption_styles: list[str] | None = None


_XFADE_KIND_MAP: dict[str, str] = {
    "dissolve": "fade",
    "dip-to-black": "fadeblack",
    "push": "slideleft",
    "wipe": "wipeleft",
}


def _xfade_kind_for(transition: str | None) -> str | None:
    if not transition or transition == "cut":
        return None
    return _XFADE_KIND_MAP.get(transition)


def _run_ffmpeg(args: list[str]) -> None:
    proc = subprocess.run(  # noqa: S603
        args,
        capture_output=True,
        check=False,
    )
    if proc.returncode != 0:
        cmd = " ".join(shlex.quote(a) for a in args)
        raise RuntimeError(
            f"ffmpeg failed (rc={proc.returncode}): {cmd}\n"
            f"{proc.stderr.decode('utf-8', errors='replace')[-2000:]}"
        )


def _render_clip_part(
    source_path: str,
    spec: ClipSpec,
    out_path: str,
    width: int,
    height: int,
    fps: int,
) -> None:
    speed = spec.speed if spec.speed and spec.speed > 0 else 1.0
    opacity = max(0.0, min(1.0, spec.opacity if spec.opacity is not None else 1.0))
    volume = spec.volume if spec.volume is not None else 1.0

    vf_parts: list[str] = [
        f"scale={width}:{height}:force_original_aspect_ratio=decrease",
        f"pad={width}:{height}:(ow-iw)/2:(oh-ih)/2:black",
        f"fps={fps}",
    ]

    grade = _color_grade_filter(spec.color)
    if grade:
        vf_parts.append(grade)

    if abs(speed - 1.0) > 1e-3:
        vf_parts.append(f"setpts=PTS/{speed:.6f}")

    if opacity < 0.999:
        vf_parts.append(f"format=yuva420p,colorchannelmixer=aa={opacity:.4f}")
        pix_fmt = "yuva420p"
    else:
        pix_fmt = "yuv420p"

    af_parts: list[str] = []
    if abs(speed - 1.0) > 1e-3:
        remaining = speed
        while remaining > 2.0:
            af_parts.append("atempo=2.0")
            remaining /= 2.0
        while remaining < 0.5:
            af_parts.append("atempo=0.5")
            remaining /= 0.5
        af_parts.append(f"atempo={remaining:.6f}")
    if abs(volume - 1.0) > 1e-3:
        af_parts.append(f"volume={volume:.4f}")

    has_audio = probe_has_audio(source_path)

    vchain = ",".join(vf_parts)
    achain = ",".join(af_parts) if af_parts else "anull"

    args: list[str] = ["ffmpeg", "-y"]
    if not has_audio:
        args += ["-f", "lavfi", "-i", "anullsrc=channel_layout=stereo:sample_rate=44100"]
    args += [
        "-ss",
        f"{spec.in_seconds:.6f}",
        "-to",
        f"{spec.out_seconds:.6f}",
        "-i",
        source_path,
    ]

    if has_audio:
        filter_complex = f"[0:v]{vchain}[v];[0:a]{achain}[a]"
    else:
        filter_complex = f"[1:v]{vchain}[v];[0:a]{achain}[a]"

    args += [
        "-filter_complex",
        filter_complex,
        "-map",
        "[v]",
        "-map",
        "[a]",
    ]
    if not has_audio:
        args += ["-shortest"]

    args += [
        "-c:v",
        "libx264",
        "-preset",
        "ultrafast",
        "-pix_fmt",
        pix_fmt,
        "-c:a",
        "aac",
        "-movflags",
        "+faststart",
        out_path,
    ]
    _run_ffmpeg(args)


def _concat_simple(parts: list[str], out_path: str, tmpdir: Path) -> None:
    concat_list = tmpdir / "concat.txt"
    concat_list.write_text("\n".join(f"file '{p}'" for p in parts))
    args = [
        "ffmpeg",
        "-y",
        "-f",
        "concat",
        "-safe",
        "0",
        "-i",
        str(concat_list),
        "-c",
        "copy",
        "-movflags",
        "+faststart",
        out_path,
    ]
    _run_ffmpeg(args)


def _xfade_concat(
    parts: list[str],
    specs: list[ClipSpec],
    out_path: str,
    width: int,
    height: int,
    fps: int,
) -> None:
    n = len(parts)
    if n == 0:
        raise ValueError("no parts to concat")
    if n == 1:
        _concat_simple(parts, out_path, Path(tempfile.mkdtemp(prefix="frameos-concat-")))
        return

    args: list[str] = ["ffmpeg", "-y"]
    for p in parts:
        args += ["-i", p]

    durations = [s.output_duration for s in specs]
    transitions: list[tuple[int, str, float]] = []
    for i in range(n - 1):
        kind_out = _xfade_kind_for(specs[i].transition_out)
        kind_in = _xfade_kind_for(specs[i + 1].transition_in)
        kind = kind_out or kind_in
        if kind:
            max_d = max(0.1, min(0.5, durations[i] * 0.5, durations[i + 1] * 0.5))
            transitions.append((i, kind, max_d))

    if not transitions:
        _concat_simple(parts, out_path, Path(tempfile.mkdtemp(prefix="frameos-concat-")))
        return

    setup_parts: list[str] = []
    for i in range(n):
        setup_parts.append(
            f"[{i}:v]format=yuv420p,scale={width}:{height},fps={fps},setsar=1[v{i}]"
        )
        setup_parts.append(f"[{i}:a]anull[a{i}]")

    v_label = "v0"
    a_label = "a0"
    accumulated_video = durations[0]

    trans_by_idx = {i: (kind, dur) for i, kind, dur in transitions}

    for i in range(n - 1):
        nxt_v = f"vx{i}"
        nxt_a = f"ax{i}"
        if i in trans_by_idx:
            kind, tdur = trans_by_idx[i]
            offset = max(0.0, accumulated_video - tdur)
            setup_parts.append(
                f"[{v_label}][v{i + 1}]xfade=transition={kind}:duration={tdur:.4f}:"
                f"offset={offset:.4f}[{nxt_v}]"
            )
            setup_parts.append(
                f"[{a_label}][a{i + 1}]acrossfade=d={tdur:.4f}[{nxt_a}]"
            )
            accumulated_video = accumulated_video + durations[i + 1] - tdur
        else:
            setup_parts.append(
                f"[{v_label}][v{i + 1}]xfade=transition=fade:duration=0.0001:"
                f"offset={accumulated_video:.4f}[{nxt_v}]"
            )
            setup_parts.append(f"[{a_label}][a{i + 1}]concat=n=2:v=0:a=1[{nxt_a}]")
            accumulated_video = accumulated_video + durations[i + 1]
        v_label = nxt_v
        a_label = nxt_a

    filtergraph = ";".join(setup_parts)
    args += [
        "-filter_complex",
        filtergraph,
        "-map",
        f"[{v_label}]",
        "-map",
        f"[{a_label}]",
        "-c:v",
        "libx264",
        "-preset",
        "ultrafast",
        "-pix_fmt",
        "yuv420p",
        "-c:a",
        "aac",
        "-movflags",
        "+faststart",
        out_path,
    ]
    _run_ffmpeg(args)


def _burn_captions(
    src_path: str,
    out_path: str,
    captions: list[tuple[float, float, str]],
    caption_styles: list[str] | None,
    tmpdir: Path,
) -> None:
    styles_seq = caption_styles or ["default"] * len(captions)
    groups: dict[str, list[tuple[float, float, str]]] = {}
    for (start, end, text), style in zip(captions, styles_seq, strict=False):
        groups.setdefault(style, []).append((start, end, text))

    current_in = src_path
    next_out = out_path
    items = list(groups.items())
    for idx, (style, caps) in enumerate(items):
        srt_path = tmpdir / f"captions_{idx}.srt"
        srt_path.write_text(captions_to_srt(caps))
        force_style = _CAPTION_STYLES.get(style, _CAPTION_STYLES["default"])
        srt_escaped = str(srt_path).replace(":", r"\:").replace(",", r"\,")
        stage_out = next_out if idx == len(items) - 1 else str(tmpdir / f"stage_{idx}.mp4")
        args = [
            "ffmpeg",
            "-y",
            "-i",
            current_in,
            "-vf",
            f"subtitles='{srt_escaped}':force_style='{force_style}'",
            "-c:v",
            "libx264",
            "-preset",
            "ultrafast",
            "-pix_fmt",
            "yuv420p",
            "-c:a",
            "copy",
            "-movflags",
            "+faststart",
            stage_out,
        ]
        _run_ffmpeg(args)
        current_in = stage_out


def render_timeline(
    source_path: str,
    clip_specs: list[ClipSpec],
    output_path: str,
    options: RenderOptions | None = None,
) -> str:
    if not clip_specs:
        raise ValueError("at least one clip required")
    opts = options or RenderOptions()

    tmpdir = Path(tempfile.mkdtemp(prefix="frameos-export-"))
    parts: list[str] = []
    for i, spec in enumerate(clip_specs):
        part = str(tmpdir / f"part_{i:04d}.mp4")
        _render_clip_part(source_path, spec, part, opts.width, opts.height, opts.fps)
        parts.append(part)

    needs_captions = bool(opts.captions)
    concat_target = str(tmpdir / "concat.mp4") if needs_captions else output_path

    _xfade_concat(parts, clip_specs, concat_target, opts.width, opts.height, opts.fps)

    if needs_captions:
        _burn_captions(
            concat_target,
            output_path,
            opts.captions or [],
            opts.caption_styles,
            tmpdir,
        )

    return output_path


def trim_and_concat(
    source_path: str,
    clips: list[tuple[float, float]] | list[dict[str, Any]],
    output_path: str,
    width: int = 1280,
    height: int = 720,
    fps: int = 30,
    captions: list[tuple[float, float, str]] | None = None,
    caption_styles: list[str] | None = None,
) -> str:
    if not clips:
        raise ValueError("at least one clip required")

    specs: list[ClipSpec] = []
    for item in clips:
        if isinstance(item, ClipSpec):
            specs.append(item)
        elif isinstance(item, dict):
            raw_opacity = item.get("opacity")
            raw_volume = item.get("volume")
            specs.append(
                ClipSpec(
                    in_seconds=float(item.get("in_seconds", item.get("in", 0.0))),
                    out_seconds=float(item.get("out_seconds", item.get("out", 0.0))),
                    speed=float(item.get("speed", 1.0) or 1.0),
                    opacity=float(raw_opacity if raw_opacity is not None else 1.0),
                    volume=float(raw_volume if raw_volume is not None else 1.0),
                    color=item.get("color"),
                    transition_in=item.get("transition_in"),
                    transition_out=item.get("transition_out"),
                )
            )
        else:
            start, end = item
            specs.append(ClipSpec(in_seconds=float(start), out_seconds=float(end)))

    return render_timeline(
        source_path,
        specs,
        output_path,
        RenderOptions(
            width=width,
            height=height,
            fps=fps,
            captions=captions,
            caption_styles=caption_styles,
        ),
    )


async def async_trim_and_concat(
    source_path: str,
    clips: list[tuple[float, float]] | list[dict[str, Any]],
    output_path: str,
    width: int = 1280,
    height: int = 720,
    fps: int = 30,
    captions: list[tuple[float, float, str]] | None = None,
    caption_styles: list[str] | None = None,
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
        caption_styles,
    )
