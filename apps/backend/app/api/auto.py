from __future__ import annotations

import math
from statistics import mean, pstdev

import structlog
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel

from app.core import embeddings
from app.core.llm import LLMProvider, provider_from_header
from app.core.registry import get_asset
from app.core.transcripts import fetch_transcript_segments
from app.models.analysis import Chapter
from app.models.timeline import (
    Caption,
    Clip,
    ClipTransform,
    Timeline,
    TimelineMarker,
    TimelineMetadata,
    Track,
)

log = structlog.get_logger()
router = APIRouter(prefix="/auto", tags=["auto"])


class ViralHookRequest(BaseModel):
    asset_id: str
    project_id: str | None = None
    window_seconds: float = 60.0


class ViralHookResponse(BaseModel):
    timeline: Timeline
    start_seconds: float
    end_seconds: float
    score: float
    reason: str
    stubbed: bool


class RemoveSilencesRequest(BaseModel):
    asset_id: str
    timeline: Timeline
    keep_ms: int = 200
    threshold_ms: int = 350


class RemoveSilencesResponse(BaseModel):
    timeline: Timeline
    removed_seconds: float
    num_silences: int
    stubbed: bool


class ReframeRequest(BaseModel):
    asset_id: str
    timeline: Timeline
    target_aspect: str = "9:16"


class ReframeResponse(BaseModel):
    timeline: Timeline
    stubbed: bool


class ChaptersRequest(BaseModel):
    asset_id: str
    project_id: str | None = None


class ChaptersResponse(BaseModel):
    markers: list[TimelineMarker]
    chapters: list[Chapter]
    stubbed: bool


_HOOK_TOKENS = {
    "how",
    "why",
    "secret",
    "nobody",
    "stop",
    "wait",
    "this",
    "you",
    "i",
    "the",
    "truth",
    "never",
    "always",
    "shocking",
    "amazing",
    "crazy",
    "warning",
    "danger",
    "love",
    "hate",
    "fear",
    "win",
    "lose",
    "money",
    "free",
    "now",
    "today",
    "imagine",
    "listen",
    "watch",
    "look",
    "remember",
}

_STOP_WORDS = {
    "the", "and", "for", "with", "that", "this", "from", "have", "are", "you",
    "your", "but", "not", "was", "were", "they", "them", "their", "what",
    "when", "where", "which", "would", "could", "should", "about", "into",
    "just", "very", "much", "more", "some", "than", "then", "there", "been",
    "being", "had", "has", "all", "any", "can", "did", "does", "out", "our",
    "its", "his", "her", "him", "she", "who", "how", "why", "yes", "yeah",
    "a", "an", "of", "to", "in", "on", "is", "it", "as", "at", "be", "by",
    "or", "if", "so", "up", "we", "us", "do", "my", "me",
}

_MARKER_COLORS: list = ["blue", "green", "yellow", "purple"]


def _tokenize(text: str) -> list[str]:
    return [t.lower().strip(".,!?\"'()[]{}:;") for t in text.split() if t]


def _score_window(
    segments: list[tuple[float, float, str]],
    window_start: float,
    window_end: float,
) -> tuple[float, int, str]:
    included = [
        (start, end, text)
        for start, end, text in segments
        if end > window_start and start < window_end
    ]
    if not included:
        return 0.0, 0, ""

    window_duration = max(0.5, window_end - window_start)
    combined_text = " ".join(text for _, _, text in included)
    tokens = _tokenize(combined_text)
    word_count = len(tokens)

    density = min(1.0, word_count / (window_duration * 3.0))

    leading_text = included[0][2]
    leading_tokens = _tokenize(leading_text)[:8]
    hook_hits = sum(1 for tok in leading_tokens if tok in _HOOK_TOKENS)
    hook_bonus = min(1.0, hook_hits / 3.0)

    non_stop_tokens = [t for t in tokens if t and t not in _STOP_WORDS and len(t) > 2]
    unique_tokens = set(non_stop_tokens)
    diversity = min(1.0, len(unique_tokens) / 25.0)

    weighted = (density * 45.0) + (hook_bonus * 35.0) + (diversity * 20.0)
    return weighted, len(unique_tokens), leading_text


def _build_hook_timeline(
    asset_id: str,
    transcript: list[tuple[float, float, str]],
    start: float,
    end: float,
    score: float,
) -> Timeline:
    duration = max(0.1, end - start)
    clip = Clip(
        id="hook0",
        source=asset_id,
        **{"in": start, "out": end},
        start=0.0,
        transform=ClipTransform(crop="16:9"),
    )

    captions: list[Caption] = []
    for t_start, t_end, t_text in transcript:
        if t_end <= start or t_start >= end or not t_text:
            continue
        cap_start = max(0.0, t_start - start)
        cap_end = min(duration, t_end - start)
        if cap_end <= cap_start:
            continue
        captions.append(
            Caption(
                text=t_text,
                start=cap_start,
                end=cap_end,
                style="viral",
            )
        )

    audio_clip = Clip(
        id="hookA",
        source=asset_id,
        **{"in": start, "out": end},
        start=0.0,
    )

    tracks: list[Track] = [Track(kind="video", clips=[clip])]
    if captions:
        tracks.append(Track(kind="captions", captions=captions))
    tracks.append(Track(kind="audio", clips=[audio_clip]))
    return Timeline(
        duration=duration,
        tracks=tracks,
        metadata=TimelineMetadata(
            target_aspect="16:9",
            target_duration=duration,
            virality_score=score,
        ),
    )


@router.post("/viral-hook", response_model=ViralHookResponse)
async def viral_hook(
    request: ViralHookRequest,
    provider: LLMProvider = Depends(provider_from_header),
) -> ViralHookResponse:
    record = get_asset(request.asset_id)
    if record is None:
        raise HTTPException(404, f"asset {request.asset_id} not found")

    transcript = await fetch_transcript_segments(request.asset_id)
    window = max(5.0, float(request.window_seconds))

    if not transcript:
        asset_duration = float(record.duration_seconds or window * 2.0)
        if asset_duration < window:
            start = 0.0
            end = asset_duration
        else:
            middle = asset_duration / 2.0
            start = max(0.0, middle - window / 2.0)
            end = min(asset_duration, start + window)
        timeline = _build_hook_timeline(request.asset_id, [], start, end, 0.0)
        return ViralHookResponse(
            timeline=timeline,
            start_seconds=start,
            end_seconds=end,
            score=0.0,
            reason="no transcript available; defaulting to middle window",
            stubbed=True,
        )

    transcript_end = max(end for _, end, _ in transcript)
    step = max(1.0, window / 6.0)

    best_score = -1.0
    best_start = 0.0
    best_end = window
    best_unique = 0
    best_leading = ""

    cursor = 0.0
    while cursor <= max(0.0, transcript_end - window) + 0.01:
        win_start = cursor
        win_end = cursor + window
        score, unique_count, leading = _score_window(transcript, win_start, win_end)
        if score > best_score:
            best_score = score
            best_start = win_start
            best_end = win_end
            best_unique = unique_count
            best_leading = leading
        cursor += step

    if best_score <= 0.0:
        first_start, _, first_text = transcript[0]
        last_end = transcript[-1][1]
        best_start = first_start
        best_end = min(first_start + window, last_end)
        best_score, best_unique, best_leading = _score_window(
            transcript, best_start, best_end
        )

    reason_preview = best_leading.strip()[:40].rstrip(",.;:") or "opener"
    reason = (
        f"Dense hook-y opener '{reason_preview}' with {best_unique} unique tokens"
    )

    timeline = _build_hook_timeline(
        request.asset_id, transcript, best_start, best_end, best_score
    )
    return ViralHookResponse(
        timeline=timeline,
        start_seconds=best_start,
        end_seconds=best_end,
        score=best_score,
        reason=reason,
        stubbed=False,
    )


def _silence_gaps(
    transcript: list[tuple[float, float, str]], threshold_seconds: float
) -> list[tuple[float, float]]:
    gaps: list[tuple[float, float]] = []
    for i in range(len(transcript) - 1):
        gap_start = transcript[i][1]
        gap_end = transcript[i + 1][0]
        if gap_end - gap_start > threshold_seconds:
            gaps.append((gap_start, gap_end))
    return gaps


def _split_clip_around_silences(
    clip: Clip,
    silences: list[tuple[float, float]],
    keep_seconds: float,
) -> list[tuple[float, float]]:
    src_in = clip.in_seconds
    src_out = clip.out_seconds

    relevant: list[tuple[float, float]] = []
    for s_start, s_end in silences:
        if s_end <= src_in or s_start >= src_out:
            continue
        trimmed_start = max(src_in, s_start) + keep_seconds
        trimmed_end = min(src_out, s_end) - keep_seconds
        if trimmed_end <= trimmed_start:
            continue
        relevant.append((trimmed_start, trimmed_end))

    if not relevant:
        return [(src_in, src_out)]

    relevant.sort(key=lambda r: r[0])
    sub_ranges: list[tuple[float, float]] = []
    cursor = src_in
    for s_start, s_end in relevant:
        if s_start > cursor:
            sub_ranges.append((cursor, s_start))
        cursor = max(cursor, s_end)
    if cursor < src_out:
        sub_ranges.append((cursor, src_out))
    return [(a, b) for a, b in sub_ranges if b - a > 0.05]


def _shift_for_removed(
    original_time: float,
    cumulative_offsets: list[tuple[float, float]],
) -> float:
    shifted = original_time
    for cutoff, removed in cumulative_offsets:
        if original_time >= cutoff:
            shifted -= removed
    return max(0.0, shifted)


@router.post("/remove-silences", response_model=RemoveSilencesResponse)
async def remove_silences(
    request: RemoveSilencesRequest,
    provider: LLMProvider = Depends(provider_from_header),
) -> RemoveSilencesResponse:
    record = get_asset(request.asset_id)
    if record is None:
        raise HTTPException(404, f"asset {request.asset_id} not found")

    transcript = await fetch_transcript_segments(request.asset_id)
    if not transcript:
        return RemoveSilencesResponse(
            timeline=request.timeline,
            removed_seconds=0.0,
            num_silences=0,
            stubbed=True,
        )

    threshold_seconds = max(0.05, request.threshold_ms / 1000.0)
    keep_seconds = max(0.0, request.keep_ms / 1000.0)
    silences = _silence_gaps(transcript, threshold_seconds)

    if not silences:
        return RemoveSilencesResponse(
            timeline=request.timeline,
            removed_seconds=0.0,
            num_silences=0,
            stubbed=False,
        )

    new_tracks: list[Track] = []
    cumulative_shifts: list[tuple[float, float]] = []
    total_removed = 0.0
    total_silence_hits = 0

    for track in request.timeline.tracks:
        if track.kind not in ("video", "audio"):
            new_tracks.append(track)
            continue

        original_clips = sorted(track.clips, key=lambda c: c.start)
        rebuilt: list[Clip] = []
        timeline_cursor = 0.0
        clip_index = 0

        for clip in original_clips:
            original_clip_duration = max(0.0, clip.out_seconds - clip.in_seconds)
            sub_ranges = _split_clip_around_silences(clip, silences, keep_seconds)

            if track.kind == "video":
                clip_silence_hits = sum(
                    1
                    for s_start, s_end in silences
                    if s_end > clip.in_seconds and s_start < clip.out_seconds
                )
                total_silence_hits += clip_silence_hits

            new_clip_duration = sum(b - a for a, b in sub_ranges)
            removed_in_clip = max(0.0, original_clip_duration - new_clip_duration)

            for src_start, src_end in sub_ranges:
                rebuilt.append(
                    Clip(
                        id=f"{clip.id}-s{clip_index}",
                        source=clip.source,
                        **{"in": src_start, "out": src_end},
                        start=timeline_cursor,
                        transform=clip.transform,
                        transition_in=clip.transition_in,
                        transition_out=clip.transition_out,
                        color=clip.color,
                        volume=clip.volume,
                        opacity=clip.opacity,
                        speed=clip.speed,
                    )
                )
                timeline_cursor += src_end - src_start
                clip_index += 1

            if track.kind == "video" and removed_in_clip > 0.0:
                cumulative_shifts.append(
                    (clip.start + original_clip_duration, removed_in_clip)
                )
                total_removed += removed_in_clip

        new_tracks.append(
            Track(
                kind=track.kind,
                clips=rebuilt,
                captions=track.captions,
                broll=track.broll,
                music=track.music,
                image_stills=track.image_stills,
            )
        )

    cumulative_shifts.sort(key=lambda r: r[0])

    shifted_tracks: list[Track] = []
    for track in new_tracks:
        if track.kind == "captions":
            shifted_captions: list[Caption] = []
            for cap in track.captions:
                new_start = _shift_for_removed(cap.start, cumulative_shifts)
                new_end = _shift_for_removed(cap.end, cumulative_shifts)
                if new_end <= new_start:
                    continue
                shifted_captions.append(
                    Caption(
                        text=cap.text,
                        start=new_start,
                        end=new_end,
                        style=cap.style,
                    )
                )
            shifted_tracks.append(Track(kind="captions", captions=shifted_captions))
        elif track.kind == "broll":
            shifted_broll = []
            for slot in track.broll:
                slot_copy = slot.model_copy(
                    update={"start": _shift_for_removed(slot.start, cumulative_shifts)}
                )
                shifted_broll.append(slot_copy)
            shifted_tracks.append(Track(kind="broll", broll=shifted_broll))
        elif track.kind == "music":
            shifted_music = []
            for mus in track.music:
                shifted_music.append(
                    mus.model_copy(
                        update={
                            "start": _shift_for_removed(mus.start, cumulative_shifts)
                        }
                    )
                )
            shifted_tracks.append(Track(kind="music", music=shifted_music))
        else:
            shifted_tracks.append(track)

    new_duration = max(0.0, request.timeline.duration - total_removed)
    metadata = request.timeline.metadata.model_copy(
        update={"target_duration": new_duration}
    )
    new_timeline = Timeline(
        duration=new_duration, tracks=shifted_tracks, metadata=metadata
    )

    return RemoveSilencesResponse(
        timeline=new_timeline,
        removed_seconds=total_removed,
        num_silences=total_silence_hits,
        stubbed=False,
    )


def _zoom_for_aspect(target_aspect: str) -> float:
    mapping = {
        "9:16": 1.1,
        "1:1": 1.05,
        "16:9": 1.0,
    }
    return mapping.get(target_aspect, 1.0)


@router.post("/reframe", response_model=ReframeResponse)
async def reframe(
    request: ReframeRequest,
    provider: LLMProvider = Depends(provider_from_header),
) -> ReframeResponse:
    record = get_asset(request.asset_id)
    if record is None:
        raise HTTPException(404, f"asset {request.asset_id} not found")

    target = request.target_aspect
    if target not in ("9:16", "1:1", "16:9"):
        raise HTTPException(400, f"unsupported target_aspect: {target}")

    zoom_value = _zoom_for_aspect(target)
    new_tracks: list[Track] = []

    for track in request.timeline.tracks:
        if track.kind != "video":
            new_tracks.append(track)
            continue
        reframed_clips: list[Clip] = []
        for clip in track.clips:
            new_transform = ClipTransform(
                crop=target,
                zoom=zoom_value,
                track_face=True,
            )
            reframed_clips.append(clip.model_copy(update={"transform": new_transform}))
        new_tracks.append(
            Track(
                kind=track.kind,
                clips=reframed_clips,
                captions=track.captions,
                broll=track.broll,
                music=track.music,
                image_stills=track.image_stills,
            )
        )

    metadata = request.timeline.metadata.model_copy(update={"target_aspect": target})
    new_timeline = Timeline(
        duration=request.timeline.duration,
        tracks=new_tracks,
        metadata=metadata,
    )
    return ReframeResponse(timeline=new_timeline, stubbed=False)


def _cosine_similarity(a: list[float], b: list[float]) -> float:
    if not a or not b or len(a) != len(b):
        return 0.0
    dot = sum(x * y for x, y in zip(a, b, strict=False))
    norm_a = math.sqrt(sum(x * x for x in a))
    norm_b = math.sqrt(sum(y * y for y in b))
    if norm_a == 0.0 or norm_b == 0.0:
        return 0.0
    return dot / (norm_a * norm_b)


def _first_n_words(text: str, n: int = 4) -> str:
    words = [w for w in text.split() if w.strip()]
    return " ".join(words[:n]).strip(".,!?\"'") or "chapter"


@router.post("/chapters", response_model=ChaptersResponse)
async def chapters(
    request: ChaptersRequest,
    provider: LLMProvider = Depends(provider_from_header),
) -> ChaptersResponse:
    record = get_asset(request.asset_id)
    if record is None:
        raise HTTPException(404, f"asset {request.asset_id} not found")

    transcript = await fetch_transcript_segments(request.asset_id)
    intro_marker = TimelineMarker(frame=0, name="Intro", color="blue")
    intro_chapter = Chapter(start_seconds=0.0, title="Intro")

    if len(transcript) < 3:
        return ChaptersResponse(
            markers=[intro_marker],
            chapters=[intro_chapter],
            stubbed=True,
        )

    similarities: list[float] = []
    embedding_cache: list[list[float]] = []
    for _, _, text in transcript:
        try:
            vec = await embeddings.embed_text(text)
        except Exception as exc:  # noqa: BLE001
            log.warning(
                "frameos.auto.chapters.embed_failed",
                asset_id=request.asset_id,
                error=str(exc),
            )
            vec = []
        embedding_cache.append(vec)

    for i in range(len(embedding_cache) - 1):
        similarities.append(
            _cosine_similarity(embedding_cache[i], embedding_cache[i + 1])
        )

    if not similarities:
        return ChaptersResponse(
            markers=[intro_marker],
            chapters=[intro_chapter],
            stubbed=True,
        )

    avg_sim = mean(similarities)
    std_sim = pstdev(similarities) if len(similarities) > 1 else 0.0
    threshold = avg_sim - 0.5 * std_sim

    candidates: list[tuple[int, float]] = []
    for i, sim in enumerate(similarities):
        if sim >= threshold:
            continue
        left = similarities[i - 1] if i > 0 else math.inf
        right = similarities[i + 1] if i + 1 < len(similarities) else math.inf
        if sim <= left and sim <= right:
            candidates.append((i, sim))

    if len(candidates) > 11:
        candidates.sort(key=lambda c: c[1])
        candidates = candidates[:11]

    candidates.sort(key=lambda c: c[0])

    markers: list[TimelineMarker] = [intro_marker]
    chapter_list: list[Chapter] = [intro_chapter]

    for slot, (idx, _sim) in enumerate(candidates):
        next_segment_index = idx + 1
        if next_segment_index >= len(transcript):
            continue
        seg_start, _seg_end, seg_text = transcript[next_segment_index]
        title = _first_n_words(seg_text)
        color = _MARKER_COLORS[(slot + 1) % len(_MARKER_COLORS)]
        frame = max(0, int(seg_start * 30))
        markers.append(TimelineMarker(frame=frame, name=title, color=color))
        chapter_list.append(Chapter(start_seconds=seg_start, title=title))

    return ChaptersResponse(
        markers=markers,
        chapters=chapter_list,
        stubbed=False,
    )
