import { useEditorStore } from "@/stores/editor-store";

const TRACK_KINDS = ["video", "captions", "broll", "music"] as const;

/** Multi-track timeline. Reads tracks from the Zustand store. */
export function Timeline() {
  const timeline = useEditorStore((s) => s.timeline);
  const playhead = useEditorStore((s) => s.playhead);

  return (
    <div className="flex h-full flex-col">
      <div className="flex h-8 shrink-0 items-center gap-3 border-b border-outline-variant px-3 text-xs text-on-surface-variant">
        <span className="font-mono">
          {formatTimecode(playhead)}
        </span>
        <span className="opacity-40">·</span>
        <span>zoom · 100%</span>
        <div className="flex-1" />
        <span className="opacity-60">
          {timeline ? `${timeline.duration.toFixed(2)}s` : "no timeline"}
        </span>
      </div>

      <div className="min-h-0 flex-1 space-y-1 overflow-auto p-2">
        {TRACK_KINDS.map((kind) => {
          const track = timeline?.tracks.find((t) => t.kind === kind);
          const clipCount = track?.clips?.length ?? 0;
          return (
            <div
              key={kind}
              className="flex h-10 items-center gap-2 rounded-sm bg-surface-container-high px-3 text-xs text-on-surface-variant"
            >
              <span className="w-16 font-mono">{kind}</span>
              <span className="text-on-surface-variant/50">
                {clipCount > 0 ? `${clipCount} clips` : "empty"}
              </span>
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
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}
