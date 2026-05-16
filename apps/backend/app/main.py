from collections.abc import AsyncIterator
from contextlib import asynccontextmanager
from pathlib import Path

import structlog
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api import (
    analysis,
    assets,
    auto_edit,
    chat,
    crew,
    export,
    health,
    index_video,
    providers,
    search,
    transcribe,
)
from app.core.registry import AssetRecord, register_asset
from app.core.settings import settings
from app.core.storage import storage

log = structlog.get_logger()


async def _hydrate_assets_from_storage() -> int:
    try:
        await storage.ensure_bucket()
        async with storage._client() as client:
            response = await client.list_objects_v2(
                Bucket=settings.s3_bucket, Prefix="assets/"
            )
    except Exception as exc:  # noqa: BLE001
        log.warning("frameos.startup.hydrate_failed", error=str(exc))
        return 0

    contents = response.get("Contents", []) or []
    count = 0
    for obj in contents:
        key = obj.get("Key")
        if not key or "/" not in key:
            continue
        stem = Path(key).stem
        filename = key.split("/", 1)[1]
        register_asset(
            AssetRecord(
                asset_id=stem,
                filename=filename,
                s3_key=key,
                size_bytes=int(obj.get("Size") or 0),
                content_type="video/mp4",
            )
        )
        count += 1
    return count


@asynccontextmanager
async def lifespan(_: FastAPI) -> AsyncIterator[None]:
    log.info("frameos.backend.starting", env=settings.env, port=settings.port)
    restored = await _hydrate_assets_from_storage()
    log.info("frameos.startup.assets_restored", count=restored)
    yield
    log.info("frameos.backend.shutdown")


app = FastAPI(
    title="FrameOS Backend",
    version="0.0.0",
    description="Gemini-powered video editor backend",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(health.router)
app.include_router(providers.router)
app.include_router(assets.router)
app.include_router(analysis.router)
app.include_router(auto_edit.router)
app.include_router(chat.router)
app.include_router(crew.router)
app.include_router(export.router)
app.include_router(transcribe.router)
app.include_router(index_video.router)
app.include_router(search.router)


@app.get("/")
async def root() -> dict[str, str]:
    return {"service": "frameos-backend", "version": "0.0.0"}
