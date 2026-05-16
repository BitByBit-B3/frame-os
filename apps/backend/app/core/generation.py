import asyncio
import io
import wave
from typing import Any

import structlog

log = structlog.get_logger()

_sd_pipe: Any = None
_svd_pipe: Any = None
_musicgen_model: Any = None
_device = "cpu"


async def _import_torch() -> Any:
    import torch

    return torch


async def get_sd_pipeline() -> Any:
    global _sd_pipe
    if _sd_pipe is not None:
        return _sd_pipe
    torch = await _import_torch()
    from diffusers import AutoPipelineForText2Image

    def _load() -> Any:
        return AutoPipelineForText2Image.from_pretrained(
            "stabilityai/sdxl-turbo",
            torch_dtype=torch.float32,
        ).to(_device)

    _sd_pipe = await asyncio.to_thread(_load)
    return _sd_pipe


async def get_svd_pipeline() -> Any:
    global _svd_pipe
    if _svd_pipe is not None:
        return _svd_pipe
    torch = await _import_torch()
    from diffusers import StableVideoDiffusionPipeline

    def _load() -> Any:
        return StableVideoDiffusionPipeline.from_pretrained(
            "stabilityai/stable-video-diffusion-img2vid-xt",
            torch_dtype=torch.float32,
        ).to(_device)

    _svd_pipe = await asyncio.to_thread(_load)
    return _svd_pipe


async def get_musicgen_model() -> Any:
    global _musicgen_model
    if _musicgen_model is not None:
        return _musicgen_model
    from audiocraft.models import MusicGen

    def _load() -> Any:
        model = MusicGen.get_pretrained("facebook/musicgen-small")
        model.set_generation_params(use_sampling=True, top_k=250, top_p=0.0, temperature=1.0)
        return model

    _musicgen_model = await asyncio.to_thread(_load)
    return _musicgen_model


def _placeholder_png(width: int, height: int) -> bytes:
    from PIL import Image, ImageDraw

    img = Image.new("RGB", (width, height), color=(20, 20, 28))
    draw = ImageDraw.Draw(img)
    draw.rectangle(
        (width // 8, height // 8, width - width // 8, height - height // 8),
        outline=(80, 80, 120),
        width=4,
    )
    draw.text((width // 2 - 60, height // 2), "frameos placeholder", fill=(180, 180, 220))
    buf = io.BytesIO()
    img.save(buf, format="PNG")
    return buf.getvalue()


def _silent_wav(duration_seconds: float, sample_rate: int = 32000) -> bytes:
    n_frames = max(1, int(duration_seconds * sample_rate))
    buf = io.BytesIO()
    with wave.open(buf, "wb") as wav:
        wav.setnchannels(1)
        wav.setsampwidth(2)
        wav.setframerate(sample_rate)
        wav.writeframes(b"\x00\x00" * n_frames)
    return buf.getvalue()


def _silent_mp4(duration_seconds: float, width: int = 1024, height: int = 1024) -> bytes:
    import tempfile
    from pathlib import Path

    import ffmpeg

    tmpdir = tempfile.mkdtemp(prefix="frameos-genvideo-")
    placeholder_path = Path(tmpdir) / "frame.png"
    placeholder_path.write_bytes(_placeholder_png(width, height))
    output_path = Path(tmpdir) / "out.mp4"
    (
        ffmpeg.input(str(placeholder_path), loop=1, t=duration_seconds, framerate=24)
        .output(
            str(output_path),
            vcodec="libx264",
            pix_fmt="yuv420p",
            movflags="+faststart",
            preset="ultrafast",
        )
        .overwrite_output()
        .run(quiet=True)
    )
    data = output_path.read_bytes()
    return data


async def generate_image_bytes(
    prompt: str,
    width: int = 1024,
    height: int = 1024,
    steps: int = 1,
) -> bytes:
    try:
        pipe = await get_sd_pipeline()
    except Exception as exc:  # noqa: BLE001
        log.warning(
            "frameos.generation.image.load_failed",
            error=str(exc),
            prompt=prompt[:80],
        )
        return _placeholder_png(width, height)

    def _run() -> bytes:
        result = pipe(
            prompt=prompt,
            num_inference_steps=max(1, steps),
            guidance_scale=0.0,
            width=width,
            height=height,
        )
        img = result.images[0]
        buf = io.BytesIO()
        img.save(buf, format="PNG")
        return buf.getvalue()

    try:
        return await asyncio.to_thread(_run)
    except Exception as exc:  # noqa: BLE001
        log.warning(
            "frameos.generation.image.run_failed",
            error=str(exc),
            prompt=prompt[:80],
        )
        return _placeholder_png(width, height)


async def generate_video_bytes(
    prompt: str,
    seed_image_bytes: bytes | None = None,
    duration_seconds: float = 4.0,
    num_frames: int = 14,
    fps: int = 7,
) -> bytes:
    width = 1024
    height = 576

    if seed_image_bytes is None:
        seed_image_bytes = await generate_image_bytes(prompt, width=width, height=height, steps=1)

    try:
        pipe = await get_svd_pipeline()
    except Exception as exc:  # noqa: BLE001
        log.warning(
            "frameos.generation.video.load_failed",
            error=str(exc),
            prompt=prompt[:80],
        )
        return _silent_mp4(duration_seconds, width=width, height=height)

    def _run() -> bytes:
        import tempfile
        from pathlib import Path

        import ffmpeg
        from PIL import Image

        seed = Image.open(io.BytesIO(seed_image_bytes)).convert("RGB").resize((width, height))
        result = pipe(
            seed,
            num_frames=num_frames,
            decode_chunk_size=8,
            fps=fps,
        )
        frames = result.frames[0]

        tmpdir = tempfile.mkdtemp(prefix="frameos-svd-")
        for i, frame in enumerate(frames):
            frame.save(Path(tmpdir) / f"frame_{i:04d}.png")

        output_path = Path(tmpdir) / "out.mp4"
        (
            ffmpeg.input(str(Path(tmpdir) / "frame_%04d.png"), framerate=fps)
            .output(
                str(output_path),
                vcodec="libx264",
                pix_fmt="yuv420p",
                movflags="+faststart",
                preset="ultrafast",
            )
            .overwrite_output()
            .run(quiet=True)
        )
        return output_path.read_bytes()

    try:
        return await asyncio.to_thread(_run)
    except Exception as exc:  # noqa: BLE001
        log.warning(
            "frameos.generation.video.run_failed",
            error=str(exc),
            prompt=prompt[:80],
        )
        return _silent_mp4(duration_seconds, width=width, height=height)


async def generate_music_bytes(prompt: str, duration_seconds: float = 10.0) -> bytes:
    try:
        model = await get_musicgen_model()
    except Exception as exc:  # noqa: BLE001
        log.warning(
            "frameos.generation.music.load_failed",
            error=str(exc),
            prompt=prompt[:80],
        )
        return _silent_wav(duration_seconds)

    def _run() -> bytes:
        model.set_generation_params(duration=max(1.0, duration_seconds))
        output = model.generate([prompt], progress=False)
        sample_rate = int(model.sample_rate)
        wav_tensor = output[0].cpu().numpy()
        if wav_tensor.ndim > 1:
            wav_tensor = wav_tensor[0]
        import numpy as np

        clipped = np.clip(wav_tensor, -1.0, 1.0)
        pcm = (clipped * 32767.0).astype(np.int16).tobytes()
        buf = io.BytesIO()
        with wave.open(buf, "wb") as wav:
            wav.setnchannels(1)
            wav.setsampwidth(2)
            wav.setframerate(sample_rate)
            wav.writeframes(pcm)
        return buf.getvalue()

    try:
        return await asyncio.to_thread(_run)
    except Exception as exc:  # noqa: BLE001
        log.warning(
            "frameos.generation.music.run_failed",
            error=str(exc),
            prompt=prompt[:80],
        )
        return _silent_wav(duration_seconds)
