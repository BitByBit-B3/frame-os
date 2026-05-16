import { useMemo } from "react";
import { useEditorStore } from "@/stores/editor-store";
import { NoSelectionInspector } from "./inspector/NoSelectionInspector";
import { ClipInspector } from "./inspector/ClipInspector";
import type { Clip } from "@/types/timeline";

export function Inspector() {
  const timeline = useEditorStore((s) => s.timeline);
  const selectedClipId = useEditorStore((s) => s.selectedClipId);

  const selectedClip = useMemo<Clip | null>(() => {
    if (!timeline || !selectedClipId) return null;
    for (const track of timeline.tracks) {
      const found = track.clips?.find((c) => c.id === selectedClipId);
      if (found) return found;
    }
    return null;
  }, [timeline, selectedClipId]);

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="nle-scroll min-h-0 flex-1 px-3 pb-4 pt-2.5">
        {selectedClip ? (
          <ClipInspector clip={selectedClip} />
        ) : (
          <NoSelectionInspector />
        )}
      </div>
    </div>
  );
}
