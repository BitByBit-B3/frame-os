import { Bell, Pin } from "lucide-react";
import { useEditorStore } from "@/stores/editor-store";
import { fmtTC } from "@/lib/time";

interface StatusBarProps {
  pinnedCount?: number;
  geminiLatencyMs?: number | null;
  generatingCount?: number;
  notificationCount?: number;
  savedLabel?: string;
}

export function StatusBar({
  pinnedCount = 0,
  geminiLatencyMs = 940,
  generatingCount = 0,
  notificationCount = 0,
  savedLabel = "Saved 12s",
}: StatusBarProps) {
  const playhead = useEditorStore((s) => s.playhead);
  const selectedClipId = useEditorStore((s) => s.selectedClipId);
  const timeline = useEditorStore((s) => s.timeline);
  const tracks = timeline?.tracks ?? [];
  const videoTracks = tracks.filter((t) => t.kind === "video").length;
  const trackLabel = videoTracks > 0 ? `v1-${videoTracks}` : "no tracks";

  return (
    <div className="flex h-[22px] shrink-0 items-center gap-2 border-t border-hairline bg-panel px-3 text-[10px] text-fg-muted">
      <span className="font-mono text-fg-strong">{fmtTC(playhead)}</span>
      <Sep />
      <span>
        {selectedClipId ? "1 clip" : "0 clips"} · {trackLabel}
      </span>
      <Sep />
      <span>Snap on</span>
      {pinnedCount > 0 && (
        <>
          <Sep />
          <span className="inline-flex items-center gap-1 text-accent">
            <Pin className="size-2.5" />
            {pinnedCount} pinned
          </span>
        </>
      )}

      <div className="ml-auto flex items-center gap-2">
        <span className="inline-flex items-center gap-1">
          <span className="size-1.5 rounded-full bg-success" />
          {savedLabel}
        </span>
        <Sep />
        <span className="inline-flex items-center gap-1">
          <span className="size-1.5 rounded-full bg-success" />
          Gemini{" "}
          <span className="text-fg-subtle">
            {geminiLatencyMs != null ? `${geminiLatencyMs}ms` : "-"}
          </span>
        </span>
        {generatingCount > 0 && (
          <>
            <Sep />
            <span className="inline-flex items-center gap-1">
              <span className="size-1.5 rounded-full bg-gen" />
              {generatingCount} generating
            </span>
          </>
        )}
        <Sep />
        <span className="inline-flex cursor-pointer items-center gap-1">
          <Bell className="size-2.5" />
          {notificationCount > 0 && (
            <span className="inline-flex h-3 min-w-3 items-center justify-center rounded-sm bg-accent px-1 text-[8px] font-medium text-white">
              {notificationCount}
            </span>
          )}
        </span>
      </div>
    </div>
  );
}

function Sep() {
  return <span className="h-3 w-px bg-hairline" />;
}
