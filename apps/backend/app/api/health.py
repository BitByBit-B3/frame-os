from fastapi import APIRouter
from pydantic import BaseModel

from app.core.settings import settings

router = APIRouter(tags=["health"])


class HealthResponse(BaseModel):
    status: str
    service: str
    env: str
    version: str


@router.get("/health", response_model=HealthResponse)
async def health() -> HealthResponse:
    return HealthResponse(
        status="ok",
        service="frameos-backend",
        env=settings.env,
        version="0.0.0",
    )
