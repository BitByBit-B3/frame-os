import { Film } from "lucide-react";
import { useEditorStore } from "@/stores/editor-store";

/**
 * Video preview. Will wrap @remotion/player against the Zustand timeline once
 * we have clips to render. Placeholder for now.
 */
export function Preview() {
  const timeline = useEditorStore((s) => s.timeline);

  return (
    <div className="flex h-full items-center justify-center p-6">
      <div className="flex aspect-video w-full max-w-3xl items-center justify-center rounded-md border border-outline-variant bg-surface-container-high">
        {timeline ? (
          <span className="font-mono text-xs text-on-surface-variant">
            timeline · {timeline.duration.toFixed(2)}s · {timeline.tracks.length} tracks
          </span>
        ) : (
          <div className="flex flex-col items-center gap-2 text-on-surface-variant">
            <Film className="size-8 opacity-60" />
            <span className="text-sm">drop a video to begin</span>
          </div>
        )}
      </div>
    </div>
  );
}
