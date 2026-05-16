import structlog
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel

from app.core import embeddings
from app.core.qdrant import ensure_collection, get_qdrant

log = structlog.get_logger()
router = APIRouter(prefix="/search", tags=["search"])


class SearchRequest(BaseModel):
    query: str
    asset_id: str | None = None
    project_id: str | None = None
    limit: int = 10


class SearchHit(BaseModel):
    asset_id: str
    project_id: str | None = None
    timestamp: float
    end: float | None = None
    kind: str
    text: str
    score: float


class SearchResponse(BaseModel):
    query: str
    hits: list[SearchHit]


@router.post("", response_model=SearchResponse)
async def search(request: SearchRequest) -> SearchResponse:
    query = request.query.strip()
    if not query:
        raise HTTPException(400, "empty query")

    vector = await embeddings.embed_text(query)
    if not vector:
        raise HTTPException(502, "failed to embed query")

    qdrant = get_qdrant()
    await ensure_collection(qdrant)

    query_filter = None
    if request.asset_id or request.project_id:
        from qdrant_client.http.models import FieldCondition, Filter, MatchValue

        conditions: list[FieldCondition] = []
        if request.asset_id:
            conditions.append(
                FieldCondition(
                    key="asset_id",
                    match=MatchValue(value=request.asset_id),
                )
            )
        if request.project_id:
            conditions.append(
                FieldCondition(
                    key="project_id",
                    match=MatchValue(value=request.project_id),
                )
            )
        query_filter = Filter(must=conditions)

    response = await qdrant.query_points(
        collection_name="frameos",
        query=vector,
        query_filter=query_filter,
        limit=max(1, min(50, request.limit)),
        with_payload=True,
    )

    hits: list[SearchHit] = []
    for r in response.points:
        payload = r.payload or {}
        project_payload = payload.get("project_id")
        hits.append(
            SearchHit(
                asset_id=str(payload.get("asset_id", "")),
                project_id=str(project_payload) if project_payload else None,
                timestamp=float(payload.get("timestamp", 0.0)),
                end=float(payload["end"]) if payload.get("end") is not None else None,
                kind=str(payload.get("kind", "")),
                text=str(payload.get("text", "")),
                score=float(r.score),
            )
        )

    return SearchResponse(query=query, hits=hits)
