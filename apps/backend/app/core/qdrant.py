"""Qdrant client wrapper — semantic search over transcripts and embeddings cache.

Self-hosted in the kind cluster (see infra/k8s/qdrant-*.yaml). Connection URL
comes from settings.qdrant_url. Use `get_qdrant()` as a FastAPI dependency.
"""

from qdrant_client import AsyncQdrantClient
from qdrant_client.http.models import Distance, VectorParams

from app.core.settings import settings

_GEMINI_EMBED_DIM = 768  # gemini text-embedding-004 / 005 native dimension


def get_qdrant() -> AsyncQdrantClient:
    """Return an async Qdrant client wired to the in-cluster service."""
    return AsyncQdrantClient(url=settings.qdrant_url)


async def ensure_collection(
    client: AsyncQdrantClient,
    name: str | None = None,
    vector_size: int = _GEMINI_EMBED_DIM,
) -> None:
    """Create the FrameOS collection if it doesn't exist. Idempotent."""
    collection = name or settings.qdrant_collection
    existing = await client.get_collections()
    if any(c.name == collection for c in existing.collections):
        return
    await client.create_collection(
        collection_name=collection,
        vectors_config=VectorParams(size=vector_size, distance=Distance.COSINE),
    )
