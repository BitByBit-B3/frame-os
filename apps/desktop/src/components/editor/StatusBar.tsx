import { Bell, Pin } from "lucide-react";
import { useEditorStore } from "@/stores/editor-store";
import { fmtTC } from "@/lib/time";

interface StatusBarProps {
  pinnedCount?: number;
  providerLatencyMs?: number | null;
  generatingCount?: number;
  notificationCount?: number;
  savedLabel?: string;
}

export function StatusBar({
  pinnedCount = 0,
  providerLatencyMs = null,
  generatingCount = 0,
  notificationCount = 0,
  savedLabel = "-",
}: StatusBarProps) {
  const playhead = useEditorStore((s) => s.playhead);
  const selectedClipIds = useEditorStore((s) => s.selectedClipIds);
  const timeline = useEditorStore((s) => s.timeline);
  const provider = useEditorStore((s) => s.provider);
  const providerLabel = provider === "gemini" ? "Gemini" : "Local";
  const tracks = timeline?.tracks ?? [];
  const videoTracks = tracks.filter((t) => t.kind === "video").length;
  const trackLabel = videoTracks > 0 ? `v1-${videoTracks}` : "no tracks";

  return (
    <div className="flex h-[22px] shrink-0 items-center gap-3 border-t border-hairline bg-toolbar px-2.5 font-mono text-[10px] text-fg-muted">
      <span className="text-fg-strong">{fmtTC(playhead)}</span>
      <Sep />
      <span>
        {selectedClipIds.length === 1
          ? "1 clip"
          : selectedClipIds.length > 1
            ? `${selectedClipIds.length} clips`
            : "0 clips"} · {trackLabel}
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

      <div className="ml-auto flex items-center gap-3">
        <span className="inline-flex items-center gap-1">
          <span className="size-[5px] rounded-full bg-success" />
          {savedLabel}
        </span>
        <Sep />
        <span className="inline-flex items-center gap-1">
          <span className="size-[5px] rounded-full bg-success" />
          {providerLabel}{" "}
          <span className="text-fg-subtle">
            {providerLatencyMs != null ? `${providerLatencyMs}ms` : "-"}
          </span>
        </span>
        {generatingCount > 0 && (
          <>
            <Sep />
            <span className="inline-flex items-center gap-1">
              <span className="size-[5px] animate-nle-pulse rounded-full bg-gen" />
              {generatingCount} generating
            </span>
          </>
        )}
        <Sep />
        <span className="inline-flex cursor-pointer items-center gap-1">
          <Bell className="size-2.5" />
          {notificationCount > 0 && (
            <span className="inline-flex h-3 min-w-3 items-center justify-center rounded-xs bg-accent px-1 text-[8px] font-medium text-white">
              {notificationCount}
            </span>
          )}
        </span>
      </div>
    </div>
  );
}

function Sep() {
  return <span className="h-2.5 w-px bg-hairline" />;
}
