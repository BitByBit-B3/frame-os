"""Health endpoints — used by k8s probes and the desktop hello-world."""

from fastapi import APIRouter
from pydantic import BaseModel

from app.core.settings import settings

router = APIRouter(tags=["health"])


class HealthResponse(BaseModel):
    """Health response shape — consumed by the desktop and by k8s probes."""

    status: str
    service: str
    env: str
    version: str


@router.get("/health", response_model=HealthResponse)
async def health() -> HealthResponse:
    """Return service identity and environment."""
    return HealthResponse(
        status="ok",
        service="frameos-backend",
        env=settings.env,
        version="0.0.0",
    )
