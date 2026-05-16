import { useRef } from "react";
import { useEditorStore } from "@/stores/editor-store";
import { cn } from "@/lib/utils";
import type { TrackKind } from "@/types/timeline";

const TRACK_KINDS: TrackKind[] = ["video", "image", "captions", "broll", "music"];
const TRACK_LABEL: Record<TrackKind, string> = {
  video: "video",
  audio: "audio",
  image: "image",
  captions: "captions",
  broll: "b-roll",
  music: "music",
};

export function Timeline() {
  const timeline = useEditorStore((s) => s.timeline);
  const playhead = useEditorStore((s) => s.playhead);
  const selectedClipId = useEditorStore((s) => s.selectedClipId);
  const selectClip = useEditorStore((s) => s.selectClip);
  const setPlayhead = useEditorStore((s) => s.setPlayhead);
  const trackRef = useRef<HTMLDivElement>(null);

  const duration = timeline?.duration ?? 0;

  function pctOf(seconds: number): number {
    if (duration <= 0) return 0;
    return Math.max(0, Math.min(100, (seconds / duration) * 100));
  }

  function handleTrackClick(e: React.MouseEvent<HTMLDivElement>) {
    if (!trackRef.current || duration <= 0) return;
    const rect = trackRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const ratio = Math.max(0, Math.min(1, x / rect.width));
    setPlayhead(ratio * duration);
  }

  return (
    <div className="flex h-full flex-col">
      <div className="flex h-8 shrink-0 items-center gap-3 border-b border-outline-variant px-3 text-xs text-on-surface-variant">
        <span className="font-mono">{formatTimecode(playhead)}</span>
        <span className="opacity-40">|</span>
        <span>{duration > 0 ? `${duration.toFixed(2)}s` : "no timeline"}</span>
        <div className="flex-1" />
        {timeline?.metadata.virality_score != null && (
          <span className="opacity-70">
            virality {timeline.metadata.virality_score.toFixed(0)}
          </span>
        )}
        {timeline?.metadata.target_aspect && (
          <span className="opacity-70">{timeline.metadata.target_aspect}</span>
        )}
      </div>

      <div className="min-h-0 flex-1 space-y-1 overflow-auto p-2">
        {TRACK_KINDS.map((kind) => {
          const track = timeline?.tracks.find((t) => t.kind === kind);
          return (
            <div
              key={kind}
              className="flex items-center gap-2 text-xs text-on-surface-variant"
            >
              <span className="w-16 shrink-0 font-mono">{TRACK_LABEL[kind]}</span>
              <div
                ref={kind === "video" ? trackRef : undefined}
                onClick={kind === "video" ? handleTrackClick : undefined}
                className={cn(
                  "relative h-10 flex-1 rounded-sm bg-surface-container-high",
                  kind === "video" && "cursor-pointer",
                )}
              >
                {kind === "video" &&
                  duration > 0 &&
                  track?.clips?.map((clip) => {
                    const width = pctOf(clip.out - clip.in);
                    const left = pctOf(clip.start);
                    const selected = clip.id === selectedClipId;
                    return (
                      <button
                        key={clip.id}
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          selectClip(clip.id);
                        }}
                        style={{ left: `${left}%`, width: `${width}%` }}
                        className={cn(
                          "absolute inset-y-1 overflow-hidden rounded-xs border px-1 text-left text-[10px] font-mono transition-colors",
                          selected
                            ? "border-primary bg-primary-container text-on-primary-container"
                            : "border-primary/50 bg-primary/30 text-on-surface hover:bg-primary/40",
                        )}
                      >
                        <div className="truncate">{clip.id}</div>
                        <div className="truncate opacity-60">
                          {(clip.out - clip.in).toFixed(1)}s
                        </div>
                      </button>
                    );
                  })}

                {kind === "captions" &&
                  duration > 0 &&
                  track?.captions?.map((cap, i) => {
                    const width = pctOf(cap.end - cap.start);
                    const left = pctOf(cap.start);
                    return (
                      <div
                        key={i}
                        style={{ left: `${left}%`, width: `${width}%` }}
                        className="absolute inset-y-2 overflow-hidden rounded-xs border border-accent-strong/50 bg-accent-strong/20 px-1 text-[10px] text-on-surface"
                        title={cap.text}
                      >
                        <div className="truncate">{cap.text}</div>
                      </div>
                    );
                  })}

                {kind === "broll" &&
                  duration > 0 &&
                  track?.broll?.map((slot) => {
                    const width = pctOf(slot.duration);
                    const left = pctOf(slot.start);
                    return (
                      <div
                        key={slot.id}
                        style={{ left: `${left}%`, width: `${width}%` }}
                        className="absolute inset-y-2 overflow-hidden rounded-xs border border-tertiary/50 bg-tertiary/20 px-1 text-[10px] text-on-surface"
                        title={slot.keyword ?? slot.id}
                      >
                        <div className="truncate">{slot.keyword ?? slot.id}</div>
                      </div>
                    );
                  })}

                {kind === "image" &&
                  duration > 0 &&
                  track?.image_stills?.map((still) => {
                    const width = pctOf(still.duration);
                    const left = pctOf(still.start);
                    const label = still.source.split("/").pop() ?? still.id;
                    return (
                      <div
                        key={still.id}
                        style={{ left: `${left}%`, width: `${width}%` }}
                        className="absolute inset-y-2 overflow-hidden rounded-xs border border-secondary/50 bg-secondary/20 px-1 text-[10px] text-on-surface"
                        title={label}
                      >
                        <div className="truncate">{label}</div>
                      </div>
                    );
                  })}

                {kind === "music" &&
                  duration > 0 &&
                  track?.music?.map((m, i) => {
                    const width = pctOf(m.duration ?? duration);
                    const left = pctOf(m.start);
                    return (
                      <div
                        key={i}
                        style={{ left: `${left}%`, width: `${width}%` }}
                        className="absolute inset-y-2 overflow-hidden rounded-xs border border-secondary/40 bg-secondary/20 px-1 text-[10px] text-on-surface"
                      >
                        <div className="truncate">♪ {m.mood}</div>
                      </div>
                    );
                  })}

                {duration <= 0 && (
                  <div className="flex h-full items-center px-2 text-on-surface-variant/40">
                    empty
                  </div>
                )}

                {kind === "video" && duration > 0 && (
                  <div
                    style={{ left: `${pctOf(playhead)}%` }}
                    className="pointer-events-none absolute inset-y-0 w-px bg-on-surface"
                  />
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function formatTimecode(seconds: number): string {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = Math.floor(seconds % 60);
  const cs = Math.floor((seconds * 100) % 100);
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}.${String(cs).padStart(2, "0")}`;
}
