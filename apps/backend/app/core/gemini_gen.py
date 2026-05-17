import asyncio

import structlog
from google import genai
from google.genai import types

from app.core.settings import settings

log = structlog.get_logger()

IMAGEN_MODEL = "imagen-4.0-fast-generate-001"
VEO_MODEL = "veo-3.1-fast-generate-preview"
VISION_MODEL = "gemini-2.5-flash"


def _client() -> genai.Client:
    return genai.Client(api_key=settings.gemini_api_key)


def _aspect_ratio_for(width: int, height: int) -> str:
    if height <= 0:
        return "1:1"
    ratio = width / height
    candidates = {
        "16:9": 16 / 9,
        "9:16": 9 / 16,
        "1:1": 1.0,
        "4:3": 4 / 3,
        "3:4": 3 / 4,
    }
    return min(candidates.items(), key=lambda kv: abs(kv[1] - ratio))[0]


IMAGEN_TIMEOUT_SECONDS = 30.0
VEO_TIMEOUT_SECONDS = 300.0


async def imagen_generate(prompt: str, width: int, height: int) -> bytes:
    aspect_ratio = _aspect_ratio_for(width, height)
    log.info(
        "frameos.gemini_gen.imagen_starting",
        prompt=prompt[:80],
        aspect_ratio=aspect_ratio,
    )
    client = _client()
    try:
        response = await asyncio.wait_for(
            client.aio.models.generate_images(
                model=IMAGEN_MODEL,
                prompt=prompt,
                config=types.GenerateImagesConfig(
                    number_of_images=1,
                    aspect_ratio=aspect_ratio,
                ),
            ),
            timeout=IMAGEN_TIMEOUT_SECONDS,
        )
    except TimeoutError as exc:
        log.warning("frameos.gemini_gen.imagen_timeout", seconds=IMAGEN_TIMEOUT_SECONDS)
        raise RuntimeError(
            f"Imagen call timed out after {IMAGEN_TIMEOUT_SECONDS:.0f}s (check API key)"
        ) from exc
    except Exception as exc:
        log.warning("frameos.gemini_gen.imagen_failed", error=str(exc))
        raise RuntimeError(f"Imagen call failed: {exc}") from exc
    generated = getattr(response, "generated_images", None) or []
    if not generated:
        raise RuntimeError("Imagen returned no images")
    image = getattr(generated[0], "image", None)
    image_bytes = getattr(image, "image_bytes", None) if image is not None else None
    if not image_bytes:
        raise RuntimeError("Imagen returned empty image bytes")
    log.info("frameos.gemini_gen.imagen_done", size_bytes=len(image_bytes))
    return bytes(image_bytes)


async def veo_generate(prompt: str, duration_seconds: float) -> bytes:
    duration = max(1, int(duration_seconds))
    log.info(
        "frameos.gemini_gen.veo_starting",
        prompt=prompt[:80],
        duration_seconds=duration,
    )
    client = _client()
    try:
        operation = await asyncio.wait_for(
            client.aio.models.generate_videos(
                model=VEO_MODEL,
                prompt=prompt,
                config=types.GenerateVideosConfig(duration_seconds=duration),
            ),
            timeout=30.0,
        )
    except TimeoutError as exc:
        log.warning("frameos.gemini_gen.veo_kickoff_timeout")
        raise RuntimeError(
            "Veo kickoff timed out after 30s (check API key)"
        ) from exc
    except Exception as exc:
        log.warning("frameos.gemini_gen.veo_failed", error=str(exc))
        raise RuntimeError(f"Veo call failed: {exc}") from exc

    poll_count = 0
    max_polls = int(VEO_TIMEOUT_SECONDS / 5.0)
    while not getattr(operation, "done", False):
        if poll_count >= max_polls:
            raise RuntimeError("Veo generation timed out")
        await asyncio.sleep(5.0)
        try:
            operation = await asyncio.wait_for(
                client.aio.operations.get(operation),
                timeout=15.0,
            )
        except TimeoutError as exc:
            raise RuntimeError("Veo polling timed out") from exc
        poll_count += 1

    response = getattr(operation, "response", None)
    generated_videos = getattr(response, "generated_videos", None) if response else None
    if not generated_videos:
        raise RuntimeError("Veo returned no videos")

    video_ref = getattr(generated_videos[0], "video", None)
    if video_ref is None:
        raise RuntimeError("Veo returned no video reference")

    downloaded = await client.aio.files.download(file=video_ref)
    video_bytes = bytes(downloaded) if downloaded else b""
    if not video_bytes:
        raise RuntimeError("Veo returned empty video bytes")
    log.info("frameos.gemini_gen.veo_done", size_bytes=len(video_bytes))
    return video_bytes


async def gemini_describe_image(image_bytes: bytes, mime_type: str, prompt: str) -> str:
    client = _client()
    response = await client.aio.models.generate_content(
        model=VISION_MODEL,
        contents=[
            types.Part.from_bytes(data=image_bytes, mime_type=mime_type),
            prompt,
        ],
    )
    text = getattr(response, "text", None) or ""
    if not text:
        raise RuntimeError("Gemini vision returned empty text")
    return text.strip()
