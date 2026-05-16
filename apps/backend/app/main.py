"""FrameOS backend — FastAPI entry point."""

from contextlib import asynccontextmanager
from collections.abc import AsyncIterator

import structlog
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api import health
from app.core.settings import settings

log = structlog.get_logger()


@asynccontextmanager
async def lifespan(_: FastAPI) -> AsyncIterator[None]:
    """Startup and shutdown hooks."""
    log.info("frameos.backend.starting", env=settings.env, port=settings.port)
    yield
    log.info("frameos.backend.shutdown")


app = FastAPI(
    title="FrameOS Backend",
    version="0.0.0",
    description="Gemini-powered video editor backend",
    lifespan=lifespan,
)

# CORS: desktop calls backend; in dev allow everything.
# Tighten to specific origins when we ship a real deployed product.
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(health.router)


@app.get("/")
async def root() -> dict[str, str]:
    """Service banner — name and version."""
    return {"service": "frameos-backend", "version": "0.0.0"}
