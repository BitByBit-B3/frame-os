import structlog
from qdrant_client.http.models import FieldCondition, Filter, MatchValue

from app.core.qdrant import get_qdrant
from app.core.settings import settings

log = structlog.get_logger()


async def fetch_transcript_segments(asset_id: str) -> list[tuple[float, float, str]]:
    qdrant = get_qdrant()
    try:
        scroll = await qdrant.scroll(
            collection_name=settings.qdrant_collection,
            scroll_filter=Filter(
                must=[
                    FieldCondition(key="asset_id", match=MatchValue(value=asset_id)),
                    FieldCondition(key="kind", match=MatchValue(value="transcript")),
                ]
            ),
            limit=500,
            with_payload=True,
        )
        points, _ = scroll
    except Exception as exc:  # noqa: BLE001
        log.warning(
            "frameos.transcripts.lookup_failed",
            asset_id=asset_id,
            error=str(exc),
        )
        return []

    rows: list[tuple[float, float, str]] = []
    for p in points:
        payload = p.payload or {}
        text = str(payload.get("text", "")).strip()
        if not text:
            continue
        start = float(payload.get("timestamp", 0.0) or 0.0)
        end = float(payload.get("end", start) or start)
        if end <= start:
            end = start + 0.5
        rows.append((start, end, text))
    rows.sort(key=lambda r: r[0])
    return rows
