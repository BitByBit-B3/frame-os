from collections.abc import AsyncIterator
from contextlib import asynccontextmanager
from pathlib import Path

import structlog
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api import (
    analysis,
    assets,
    auto,
    auto_edit,
    captions,
    chat,
    crew,
    export,
    generate_image,
    generate_music,
    generate_sfx,
    generate_video,
    health,
    index_video,
    projects,
    providers,
    search,
    transcribe,
)
from app.core import db
from app.core.registry import (
    AssetRecord,
    get_asset,
    hydrate_assets_from_db,
    persist_asset,
    register_asset,
)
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
        if get_asset(stem) is not None:
            continue
        record = AssetRecord(
            asset_id=stem,
            filename=filename,
            s3_key=key,
            size_bytes=int(obj.get("Size") or 0),
            content_type="video/mp4",
        )
        register_asset(record)
        try:
            await persist_asset(record)
        except Exception as exc:  # noqa: BLE001
            log.warning(
                "frameos.startup.persist_failed",
                asset_id=stem,
                error=str(exc),
            )
        count += 1
    return count


@asynccontextmanager
async def lifespan(_: FastAPI) -> AsyncIterator[None]:
    log.info("frameos.backend.starting", env=settings.env, port=settings.port)
    try:
        await db.init_db()
    except Exception as exc:  # noqa: BLE001
        log.warning("frameos.startup.db_init_failed", error=str(exc))

    try:
        hydrated_from_db = await hydrate_assets_from_db()
    except Exception as exc:  # noqa: BLE001
        log.warning("frameos.startup.db_hydrate_failed", error=str(exc))
        hydrated_from_db = 0
    log.info("frameos.startup.assets_from_db", count=hydrated_from_db)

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
app.include_router(projects.router)
app.include_router(assets.router)
app.include_router(analysis.router)
app.include_router(auto.router)
app.include_router(auto_edit.router)
app.include_router(captions.router)
app.include_router(chat.router)
app.include_router(crew.router)
app.include_router(export.router)
app.include_router(transcribe.router)
app.include_router(index_video.router)
app.include_router(search.router)
app.include_router(generate_image.router)
app.include_router(generate_video.router)
app.include_router(generate_music.router)
app.include_router(generate_sfx.router)


@app.get("/")
async def root() -> dict[str, str]:
    return {"service": "frameos-backend", "version": "0.0.0"}
