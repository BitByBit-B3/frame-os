from __future__ import annotations

from typing import Any

import structlog
from qdrant_client.http.models import FieldCondition, Filter, MatchValue

from app.core.qdrant import ensure_collection, get_qdrant
from app.core.registry import AssetRecord, assets_for_project
from app.core.settings import settings

log = structlog.get_logger()


_MAX_CONTEXT_CHARS = 3000


def _format_timestamp(seconds: float) -> str:
    if seconds < 0:
        seconds = 0.0
    total = int(seconds)
    minutes = total // 60
    secs = total % 60
    return f"{minutes}:{secs:02d}"


async def _fetch_asset_points(
    project_id: str, asset_id: str
) -> list[dict[str, Any]]:
    qdrant = get_qdrant()
    try:
        await ensure_collection(qdrant)
    except Exception as exc:  # noqa: BLE001
        log.warning("frameos.project_context.collection_ensure_failed", error=str(exc))
        return []

    must = [
        FieldCondition(key="asset_id", match=MatchValue(value=asset_id)),
        FieldCondition(key="project_id", match=MatchValue(value=project_id)),
    ]
    points: list[dict[str, Any]] = []
    offset: Any = None
    while True:
        try:
            scroll = await qdrant.scroll(
                collection_name=settings.qdrant_collection,
                scroll_filter=Filter(must=must),
                with_payload=True,
                limit=128,
                offset=offset,
            )
        except Exception as exc:  # noqa: BLE001
            log.warning(
                "frameos.project_context.scroll_failed",
                asset_id=asset_id,
                error=str(exc),
            )
            break
        batch, next_offset = scroll
        for point in batch:
            if point.payload:
                points.append(dict(point.payload))
        if next_offset is None:
            break
        offset = next_offset
    return points


def _kind_label(record: AssetRecord) -> str:
    if record.kind == "image":
        return "image"
    if record.kind == "audio":
        return "audio"
    return "video"


def _duration_label(record: AssetRecord) -> str:
    if record.kind == "image":
        return "still"
    if record.duration_seconds is not None:
        return f"{record.duration_seconds:.1f}s"
    return "unknown"


def _format_asset_block(record: AssetRecord, points: list[dict[str, Any]]) -> str:
    transcripts = sorted(
        (p for p in points if p.get("kind") == "transcript"),
        key=lambda p: float(p.get("timestamp", 0.0)),
    )
    frames = sorted(
        (p for p in points if p.get("kind") == "frame"),
        key=lambda p: float(p.get("timestamp", 0.0)),
    )

    lines: list[str] = []
    header = (
        f"ASSET {record.asset_id} · {record.filename} "
        f"· {_kind_label(record)} · {_duration_label(record)}"
    )
    lines.append(header)

    if transcripts:
        lines.append("TRANSCRIPT")
        for point in transcripts:
            ts = _format_timestamp(float(point.get("timestamp", 0.0)))
            text = str(point.get("text", "")).strip()
            if not text:
                continue
            lines.append(f"  {ts} — {text}")

    if frames:
        lines.append("FRAMES")
        for point in frames:
            ts = _format_timestamp(float(point.get("timestamp", 0.0)))
            text = str(point.get("text", "")).strip()
            if not text:
                continue
            lines.append(f"  {ts} — {text}")

    return "\n".join(lines)


def _truncate_to_budget(blocks: list[str], budget: int) -> list[str]:
    if not blocks:
        return blocks
    kept: list[str] = []
    running = 0
    for block in reversed(blocks):
        cost = len(block) + 2
        if running + cost > budget and kept:
            break
        kept.append(block)
        running += cost
    kept.reverse()
    return kept


async def build_for_chat(project_id: str | None) -> str:
    if not project_id:
        return ""

    assets = assets_for_project(project_id)
    if not assets:
        return ""

    assets_sorted = sorted(assets, key=lambda a: a.created_at or "")

    blocks: list[str] = []
    for record in assets_sorted:
        points = await _fetch_asset_points(project_id, record.asset_id)
        block = _format_asset_block(record, points)
        blocks.append(block)

    header = f"Project assets ({len(assets_sorted)}):"
    body_budget = max(0, _MAX_CONTEXT_CHARS - len(header) - 2)
    kept_blocks = _truncate_to_budget(blocks, body_budget)
    if not kept_blocks:
        return header

    return header + "\n\n" + "\n\n".join(kept_blocks)
