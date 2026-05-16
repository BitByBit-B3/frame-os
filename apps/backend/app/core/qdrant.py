from qdrant_client import AsyncQdrantClient
from qdrant_client.http.exceptions import UnexpectedResponse
from qdrant_client.http.models import Distance, VectorParams

from app.core.settings import settings

GEMINI_EMBED_DIM = 768


def get_qdrant() -> AsyncQdrantClient:
    return AsyncQdrantClient(url=settings.qdrant_url)


async def ensure_collection(
    client: AsyncQdrantClient,
    name: str | None = None,
    vector_size: int = GEMINI_EMBED_DIM,
) -> None:
    collection = name or settings.qdrant_collection
    existing = await client.get_collections()
    if any(c.name == collection for c in existing.collections):
        return
    try:
        await client.create_collection(
            collection_name=collection,
            vectors_config=VectorParams(size=vector_size, distance=Distance.COSINE),
        )
    except UnexpectedResponse as exc:
        if exc.status_code != 409:
            raise
