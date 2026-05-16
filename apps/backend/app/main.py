from collections.abc import AsyncIterator
from contextlib import asynccontextmanager

import structlog
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api import analysis, assets, auto_edit, chat, export, health, providers, transcribe
from app.core.settings import settings

log = structlog.get_logger()


@asynccontextmanager
async def lifespan(_: FastAPI) -> AsyncIterator[None]:
    log.info("frameos.backend.starting", env=settings.env, port=settings.port)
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
app.include_router(export.router)
app.include_router(transcribe.router)


@app.get("/")
async def root() -> dict[str, str]:
    return {"service": "frameos-backend", "version": "0.0.0"}
