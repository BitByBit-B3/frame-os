import { useMemo, useState } from "react";
import { X, Loader2, Trash2, Download } from "lucide-react";
import { useEditorStore } from "@/stores/editor-store";
import {
  apiClient,
  CAPTION_RESTYLE_STYLES,
  type CaptionDTO,
  type CaptionRestyleStyle,
} from "@/lib/api";
import type { Caption, Clip, Timeline, Track } from "@/types/timeline";
import { cn } from "@/lib/utils";

export type CaptionsToolKind = "restyle" | "cut" | "export";

export interface CaptionsToolsModalProps {
  open: boolean;
  kind: CaptionsToolKind | null;
  onClose: () => void;
  onFlash?: (message: string, kind?: "info" | "error") => void;
}

const TITLES: Record<CaptionsToolKind, string> = {
  restyle: "Re-style captions",
  cut: "Cut by transcript",
  export: "Export SRT / VTT",
};

const STYLE_LABELS: Record<CaptionRestyleStyle, string> = {
  mrbeast: "MrBeast",
  submagic: "Submagic",
  casual: "Casual",
  documentary: "Documentary",
  viral: "Viral",
  minimal: "Minimal",
};

const STYLE_PREVIEWS: Record<CaptionRestyleStyle, string> = {
  mrbeast: "WATCH THIS!",
  submagic: "Wait what",
  casual: "okay so check this out",
  documentary: "He grew up in the desert.",
  viral: "you won't believe",
  minimal: "look here",
};

const STYLE_PREVIEW_CLASS: Record<CaptionRestyleStyle, string> = {
  mrbeast: "font-extrabold uppercase tracking-wide text-fg-strong",
  submagic: "font-semibold text-fg-strong",
  casual: "font-normal text-fg-default",
  documentary: "font-serif text-fg-strong",
  viral: "font-semibold italic text-fg-strong",
  minimal: "font-light lowercase text-fg-muted",
};

function flattenCaptions(timeline: Timeline | null): { caption: Caption; trackIndex: number; captionIndex: number }[] {
  if (!timeline) return [];
  const out: { caption: Caption; trackIndex: number; captionIndex: number }[] = [];
  timeline.tracks.forEach((track, trackIndex) => {
    if (track.kind !== "captions" || !track.captions) return;
    track.captions.forEach((caption, captionIndex) => {
      out.push({ caption, trackIndex, captionIndex });
    });
  });
  return out;
}

function formatTimestamp(seconds: number): string {
  const total = Math.max(0, seconds);
  const m = Math.floor(total / 60);
  const s = Math.floor(total % 60);
  const ms = Math.floor((total - Math.floor(total)) * 1000);
  return `${m.toString().padStart(2, "0")}:${s.toString().padStart(2, "0")}.${ms
    .toString()
    .padStart(3, "0")}`;
}

function formatSrtTime(seconds: number): string {
  const total = Math.max(0, seconds);
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = Math.floor(total % 60);
  const ms = Math.round((total - Math.floor(total)) * 1000);
  return `${h.toString().padStart(2, "0")}:${m.toString().padStart(2, "0")}:${s
    .toString()
    .padStart(2, "0")},${ms.toString().padStart(3, "0")}`;
}

function formatVttTime(seconds: number): string {
  const total = Math.max(0, seconds);
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = Math.floor(total % 60);
  const ms = Math.round((total - Math.floor(total)) * 1000);
  return `${h.toString().padStart(2, "0")}:${m.toString().padStart(2, "0")}:${s
    .toString()
    .padStart(2, "0")}.${ms.toString().padStart(3, "0")}`;
}

function buildSrt(captions: Caption[]): string {
  return captions
    .map((c, i) => `${i + 1}\n${formatSrtTime(c.start)} --> ${formatSrtTime(c.end)}\n${c.text}\n`)
    .join("\n");
}

function buildVtt(captions: Caption[]): string {
  const body = captions
    .map((c) => `${formatVttTime(c.start)} --> ${formatVttTime(c.end)}\n${c.text}\n`)
    .join("\n");
  return `WEBVTT\n\n${body}`;
}

function sanitizeFilename(name: string): string {
  return name.trim().replace(/[^a-zA-Z0-9._-]+/g, "_") || "captions";
}

function triggerDownload(filename: string, content: string, mime: string): void {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 0);
}

function captionsTrackIndex(timeline: Timeline): number {
  return timeline.tracks.findIndex((t) => t.kind === "captions");
}

interface RestyledCaption {
  text: string;
  start: number;
  end: number;
  style?: Caption["style"];
}

function applyRestyledCaptionsToTimeline(
  timeline: Timeline,
  restyled: RestyledCaption[],
): Timeline {
  const trackIdx = captionsTrackIndex(timeline);
  if (trackIdx < 0) return timeline;
  const tracks = timeline.tracks.slice();
  const target = tracks[trackIdx];
  if (!target) return timeline;
  const existing = target.captions ?? [];
  const next: Caption[] = restyled.slice(0, existing.length).map((row, i) => {
    const base = existing[i];
    if (!base) {
      return {
        text: row.text,
        start: row.start,
        end: row.end,
        style: row.style ?? "default",
      };
    }
    return { ...base, text: row.text };
  });
  for (let i = restyled.length; i < existing.length; i++) {
    const orig = existing[i];
    if (orig) next.push(orig);
  }
  tracks[trackIdx] = { ...target, captions: next };
  return { ...timeline, tracks };
}

function cutSegmentsFromTimeline(
  timeline: Timeline,
  ranges: { start: number; end: number }[],
): Timeline {
  if (ranges.length === 0) return timeline;
  const sortedRanges = ranges
    .map((r) => ({ start: Math.max(0, r.start), end: Math.max(0, r.end) }))
    .filter((r) => r.end > r.start)
    .sort((a, b) => a.start - b.start);
  if (sortedRanges.length === 0) return timeline;

  function removedBefore(t: number): number {
    let acc = 0;
    for (const r of sortedRanges) {
      if (r.end <= t) {
        acc += r.end - r.start;
      } else if (r.start < t) {
        acc += t - r.start;
      } else {
        break;
      }
    }
    return acc;
  }

  const tracks: Track[] = timeline.tracks.map((track) => {
    if (!track.clips || track.clips.length === 0) return track;
    const nextClips: Clip[] = [];
    for (const clip of track.clips) {
      const dur = clip.out - clip.in;
      const clipStart = clip.start;
      const clipEnd = clip.start + dur;
      const overlapping = sortedRanges.filter(
        (r) => r.end > clipStart + 1e-6 && r.start < clipEnd - 1e-6,
      );
      if (overlapping.length === 0) {
        const shifted = clip.start - removedBefore(clip.start);
        nextClips.push({ ...clip, start: Math.max(0, shifted) });
        continue;
      }
      let keepSegments: { start: number; end: number }[] = [
        { start: clipStart, end: clipEnd },
      ];
      for (const r of overlapping) {
        const updated: { start: number; end: number }[] = [];
        for (const seg of keepSegments) {
          if (r.end <= seg.start || r.start >= seg.end) {
            updated.push(seg);
            continue;
          }
          if (r.start > seg.start) {
            updated.push({ start: seg.start, end: Math.min(r.start, seg.end) });
          }
          if (r.end < seg.end) {
            updated.push({ start: Math.max(r.end, seg.start), end: seg.end });
          }
        }
        keepSegments = updated;
      }
      keepSegments = keepSegments.filter((seg) => seg.end - seg.start > 0.01);
      keepSegments.forEach((seg, i) => {
        const offset = seg.start - clipStart;
        const newIn = clip.in + offset;
        const newOut = newIn + (seg.end - seg.start);
        const shiftedStart = Math.max(0, seg.start - removedBefore(seg.start));
        nextClips.push({
          ...clip,
          id: i === 0 ? clip.id : `${clip.id}-cut-${Math.round(seg.start * 100)}`,
          in: newIn,
          out: newOut,
          start: shiftedStart,
        });
      });
    }
    return { ...track, clips: nextClips };
  });

  const captionsIdx = tracks.findIndex((t) => t.kind === "captions");
  if (captionsIdx >= 0) {
    const target = tracks[captionsIdx];
    if (target && target.captions) {
      const filtered = target.captions
        .filter(
          (c) =>
            !sortedRanges.some(
              (r) => c.start >= r.start - 1e-6 && c.end <= r.end + 1e-6,
            ),
        )
        .map((c) => {
          const offsetStart = removedBefore(c.start);
          const offsetEnd = removedBefore(c.end);
          return {
            ...c,
            start: Math.max(0, c.start - offsetStart),
            end: Math.max(0, c.end - offsetEnd),
          };
        });
      tracks[captionsIdx] = { ...target, captions: filtered };
    }
  }

  let duration = 0;
  for (const track of tracks) {
    for (const clip of track.clips ?? []) {
      const end = clip.start + (clip.out - clip.in);
      if (end > duration) duration = end;
    }
    for (const cap of track.captions ?? []) {
      if (cap.end > duration) duration = cap.end;
    }
  }
  return { ...timeline, tracks, duration };
}

export function CaptionsToolsModal({
  open,
  kind,
  onClose,
  onFlash,
}: CaptionsToolsModalProps): React.JSX.Element | null {
  if (!open || !kind) return null;
  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-black/60">
      <div className="w-[560px] rounded-md border border-hairline bg-panel p-5">
        <div className="mb-3 flex items-center gap-2">
          <span className="text-[12px] font-semibold">{TITLES[kind]}</span>
          <div className="flex-1" />
          <button
            type="button"
            onClick={onClose}
            className="grid size-[22px] place-items-center rounded-sm text-fg-muted hover:bg-panel-3"
          >
            <X className="size-3" />
          </button>
        </div>
        {kind === "restyle" && (
          <RestyleBody onClose={onClose} onFlash={onFlash} />
        )}
        {kind === "cut" && <CutBody onClose={onClose} onFlash={onFlash} />}
        {kind === "export" && (
          <ExportBody onClose={onClose} onFlash={onFlash} />
        )}
      </div>
    </div>
  );
}

interface BodyProps {
  onClose: () => void;
  onFlash?: (message: string, kind?: "info" | "error") => void;
}

function RestyleBody({ onClose, onFlash }: BodyProps): React.JSX.Element {
  const timeline = useEditorStore((s) => s.timeline);
  const setTimeline = useEditorStore((s) => s.setTimeline);
  const [busyStyle, setBusyStyle] = useState<CaptionRestyleStyle | null>(null);

  const captions = useMemo(() => flattenCaptions(timeline), [timeline]);
  const captionDtos: CaptionDTO[] = useMemo(
    () =>
      captions.map(({ caption }) => ({
        text: caption.text,
        start: caption.start,
        end: caption.end,
        style: caption.style,
      })),
    [captions],
  );

  async function pickStyle(style: CaptionRestyleStyle) {
    if (busyStyle) return;
    if (captions.length === 0) {
      onFlash?.("No captions to restyle", "error");
      return;
    }
    setBusyStyle(style);
    try {
      const response = await apiClient.restyleCaptions({
        captions: captionDtos,
        style,
      });
      const current = useEditorStore.getState().timeline;
      if (current) {
        const next = applyRestyledCaptionsToTimeline(current, response.captions);
        setTimeline(next);
      }
      if (response.stubbed) {
        onFlash?.("Restyle unavailable - kept original captions", "error");
      } else {
        onFlash?.(`Restyled ${response.captions.length} captions to ${STYLE_LABELS[style]}`);
      }
      onClose();
    } catch (err) {
      onFlash?.(err instanceof Error ? err.message : String(err), "error");
    } finally {
      setBusyStyle(null);
    }
  }

  return (
    <div className="relative">
      <div className="mb-2 text-[10.5px] text-fg-muted">
        {captions.length} caption{captions.length === 1 ? "" : "s"} . Pick a style preset
      </div>
      <div className="grid grid-cols-2 gap-2">
        {CAPTION_RESTYLE_STYLES.map((style) => {
          const isBusy = busyStyle === style;
          const disabled = busyStyle != null && !isBusy;
          return (
            <button
              key={style}
              type="button"
              disabled={disabled || captions.length === 0}
              onClick={() => void pickStyle(style)}
              className={cn(
                "flex flex-col items-start gap-1 rounded-sm border border-hairline bg-panel-2 px-3 py-2 text-left transition-colors hover:bg-panel-3",
                isBusy && "ring-1 ring-accent",
                (disabled || captions.length === 0) &&
                  "cursor-not-allowed opacity-50",
              )}
            >
              <div className="flex w-full items-center gap-1.5">
                <span className="text-[11px] font-semibold text-fg-strong">
                  {STYLE_LABELS[style]}
                </span>
                <div className="flex-1" />
                {isBusy && <Loader2 className="size-3 animate-spin text-accent" />}
              </div>
              <div
                className={cn(
                  "truncate text-[11px]",
                  STYLE_PREVIEW_CLASS[style],
                )}
              >
                {STYLE_PREVIEWS[style]}
              </div>
            </button>
          );
        })}
      </div>
      {busyStyle && (
        <div className="pointer-events-none absolute inset-0 grid place-items-center rounded-sm bg-black/40">
          <div className="flex items-center gap-2 rounded-sm bg-panel px-3 py-2 text-[11px] text-fg-default">
            <Loader2 className="size-3 animate-spin text-accent" />
            Restyling captions
          </div>
        </div>
      )}
    </div>
  );
}

function CutBody({ onClose, onFlash }: BodyProps): React.JSX.Element {
  const timeline = useEditorStore((s) => s.timeline);
  const setTimeline = useEditorStore((s) => s.setTimeline);
  const flat = useMemo(() => flattenCaptions(timeline), [timeline]);
  const [pending, setPending] = useState<Set<number>>(new Set());

  function toggle(i: number) {
    setPending((prev) => {
      const next = new Set(prev);
      if (next.has(i)) next.delete(i);
      else next.add(i);
      return next;
    });
  }

  function submit() {
    const current = useEditorStore.getState().timeline;
    if (!current) {
      onFlash?.("No timeline loaded", "error");
      return;
    }
    if (pending.size === 0) {
      onFlash?.("Select captions to cut", "error");
      return;
    }
    const ranges = Array.from(pending)
      .map((i) => flat[i]?.caption)
      .filter((c): c is Caption => c != null)
      .map((c) => ({ start: c.start, end: c.end }));
    const next = cutSegmentsFromTimeline(current, ranges);
    setTimeline(next);
    onFlash?.(`Cut ${ranges.length} segment${ranges.length === 1 ? "" : "s"} from timeline`);
    onClose();
  }

  if (flat.length === 0) {
    return (
      <div className="flex flex-col items-center gap-3 py-6 text-center">
        <div className="text-[11px] text-fg-muted">
          No captions on this timeline yet
        </div>
        <button
          type="button"
          onClick={onClose}
          className="inline-flex h-7 items-center rounded-sm bg-panel-2 px-3 text-[11px] text-fg-default hover:bg-panel-3"
        >
          Close
        </button>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-2">
      <div className="text-[10.5px] text-fg-muted">
        Mark caption ranges to remove . affected video clips will be split
      </div>
      <div className="max-h-[320px] overflow-y-auto rounded-sm border border-hairline bg-panel-2">
        {flat.map(({ caption }, i) => {
          const marked = pending.has(i);
          return (
            <div
              key={`${caption.start}-${i}`}
              className={cn(
                "flex items-center gap-2 border-b border-hairline px-2 py-1.5 last:border-b-0",
                marked && "bg-[rgba(225,96,96,0.08)]",
              )}
            >
              <span className="w-[64px] shrink-0 font-mono text-[10px] text-fg-subtle">
                {formatTimestamp(caption.start)}
              </span>
              <span
                className={cn(
                  "flex-1 truncate text-[11px]",
                  marked ? "text-fg-faint line-through" : "text-fg-default",
                )}
              >
                {caption.text}
              </span>
              <button
                type="button"
                onClick={() => toggle(i)}
                className={cn(
                  "grid size-[22px] place-items-center rounded-sm",
                  marked
                    ? "bg-danger/20 text-danger hover:bg-danger/30"
                    : "text-fg-muted hover:bg-panel-3",
                )}
              >
                <Trash2 className="size-3" />
              </button>
            </div>
          );
        })}
      </div>
      <div className="flex items-center gap-2 pt-1">
        <span className="text-[10.5px] text-fg-muted">
          {pending.size} selected
        </span>
        <div className="flex-1" />
        <button
          type="button"
          onClick={onClose}
          className="inline-flex h-7 items-center rounded-sm bg-panel-2 px-3 text-[11px] text-fg-default hover:bg-panel-3"
        >
          Cancel
        </button>
        <button
          type="button"
          onClick={submit}
          disabled={pending.size === 0}
          className="inline-flex h-7 items-center rounded-sm bg-accent px-3 text-[11px] font-medium text-white hover:bg-accent-hover disabled:cursor-not-allowed disabled:opacity-50"
        >
          Cut selected
        </button>
      </div>
    </div>
  );
}

function ExportBody({ onClose, onFlash }: BodyProps): React.JSX.Element {
  const timeline = useEditorStore((s) => s.timeline);
  const project = useEditorStore((s) => s.project);
  const [format, setFormat] = useState<"srt" | "vtt">("srt");

  const captions = useMemo(
    () => flattenCaptions(timeline).map(({ caption }) => caption),
    [timeline],
  );

  function download() {
    if (captions.length === 0) {
      onFlash?.("No captions to export", "error");
      return;
    }
    const baseName = sanitizeFilename(project?.name ?? "captions");
    const filename = `${baseName}.${format}`;
    const content = format === "srt" ? buildSrt(captions) : buildVtt(captions);
    const mime = format === "srt" ? "application/x-subrip" : "text/vtt";
    triggerDownload(filename, content, mime);
    onFlash?.(`Exported ${filename}`);
    onClose();
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="text-[10.5px] text-fg-muted">
        {captions.length} caption{captions.length === 1 ? "" : "s"} . pick a subtitle format
      </div>
      <div className="grid grid-cols-2 gap-2">
        {(["srt", "vtt"] as const).map((opt) => {
          const active = format === opt;
          return (
            <label
              key={opt}
              className={cn(
                "flex cursor-pointer items-center gap-2 rounded-sm border px-3 py-2",
                active
                  ? "border-accent bg-accent-soft"
                  : "border-hairline bg-panel-2 hover:bg-panel-3",
              )}
            >
              <input
                type="radio"
                name="caption-format"
                value={opt}
                checked={active}
                onChange={() => setFormat(opt)}
                className="size-3 accent-accent"
              />
              <span className="text-[11px] font-semibold uppercase text-fg-strong">
                {opt}
              </span>
              <span className="text-[10px] text-fg-subtle">
                {opt === "srt" ? "SubRip subtitle" : "Web VTT"}
              </span>
            </label>
          );
        })}
      </div>
      <div className="flex items-center gap-2 pt-1">
        <div className="flex-1" />
        <button
          type="button"
          onClick={onClose}
          className="inline-flex h-7 items-center rounded-sm bg-panel-2 px-3 text-[11px] text-fg-default hover:bg-panel-3"
        >
          Cancel
        </button>
        <button
          type="button"
          onClick={download}
          disabled={captions.length === 0}
          className="inline-flex h-7 items-center gap-1.5 rounded-sm bg-accent px-3 text-[11px] font-medium text-white hover:bg-accent-hover disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Download className="size-3" />
          Download
        </button>
      </div>
    </div>
  );
}
