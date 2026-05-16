import { useState } from "react";
import { CircleCheck, Loader2, Sparkles, X } from "lucide-react";
import { apiClient } from "@/lib/api";
import { useEditorStore } from "@/stores/editor-store";
import { cn } from "@/lib/utils";
import type { Timeline } from "@/types/timeline";

interface AutoEditModalProps {
  open: boolean;
  onClose: () => void;
}

const PRESETS = [
  "make a 60s viral hook + 3 punchy clips with captions",
  "podcast to 3 vertical shorts under 60s each",
  "screen recording to chaptered tutorial",
  "highlight intro from the strongest 5 seconds",
];

export function AutoEditModal({ open, onClose }: AutoEditModalProps) {
  const activeAssetId = useEditorStore((s) => s.activeAssetId);
  const setTimeline = useEditorStore((s) => s.setTimeline);
  const isAutoEditing = useEditorStore((s) => s.isAutoEditing);
  const setAutoEditing = useEditorStore((s) => s.setAutoEditing);
  const [goal, setGoal] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  if (!open) return null;

  async function run() {
    if (!activeAssetId) {
      setError("upload and select an asset first");
      return;
    }
    const text = goal.trim();
    if (!text) {
      setError("describe what you want");
      return;
    }
    setError(null);
    setSuccess(null);
    setAutoEditing(true);
    try {
      const response = await apiClient.autoEdit(activeAssetId, text);
      const timeline = response.timeline as unknown as Timeline;
      setTimeline(timeline);
      const trackCount = timeline.tracks?.length ?? 0;
      const clipCount =
        timeline.tracks?.reduce((n, t) => n + (t.clips?.length ?? 0), 0) ?? 0;
      setSuccess(
        `timeline ready: ${timeline.duration.toFixed(1)}s, ${trackCount} tracks, ${clipCount} clips${response.stubbed ? " (stub mode)" : ""}`,
      );
      window.setTimeout(() => {
        setSuccess(null);
        onClose();
      }, 1500);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setAutoEditing(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl rounded-lg border border-outline-variant bg-surface-container-high p-6 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <h2 className="inline-flex items-center gap-2 text-base font-semibold text-on-surface">
            <Sparkles className="size-4 text-primary" />
            Auto-Edit
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-sm p-1 text-on-surface-variant hover:bg-surface-variant"
            aria-label="close"
          >
            <X className="size-4" />
          </button>
        </div>

        <p className="mt-2 text-xs text-on-surface-variant">
          tell FrameOS what you want and it builds an editable timeline. large
          files take 30-60s.
        </p>

        <textarea
          value={goal}
          onChange={(e) => setGoal(e.target.value)}
          placeholder="make a 60-second viral hook + 3 punchy clips with b-roll, captions, background music"
          rows={5}
          className="mt-4 w-full resize-none rounded-md border border-outline-variant bg-surface px-3 py-2 text-sm placeholder:text-on-surface-variant/50 focus:border-primary focus:outline-none"
        />

        <div className="mt-3 flex flex-wrap gap-1.5">
          {PRESETS.map((preset) => (
            <button
              key={preset}
              type="button"
              onClick={() => setGoal(preset)}
              className="rounded-full bg-secondary-container px-3 py-1 text-[10px] text-on-secondary-container hover:bg-secondary-container/80"
            >
              {preset}
            </button>
          ))}
        </div>

        {error && (
          <p className="mt-3 rounded-sm bg-error-container px-3 py-2 text-xs text-on-error-container">
            {error}
          </p>
        )}

        {success && (
          <p className="mt-3 inline-flex items-center gap-1.5 rounded-sm bg-accent-strong/20 px-3 py-2 text-xs text-on-surface">
            <CircleCheck className="size-3 text-accent-strong" />
            {success}
          </p>
        )}

        <div className="mt-5 flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-md px-4 py-2 text-sm text-on-surface-variant hover:bg-surface-variant"
          >
            cancel
          </button>
          <button
            type="button"
            onClick={run}
            disabled={isAutoEditing}
            className={cn(
              "inline-flex items-center gap-2 rounded-md bg-primary px-4 py-2 text-sm font-semibold text-on-primary transition-colors duration-short4 ease-emphasized hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-50",
            )}
          >
            {isAutoEditing && <Loader2 className="size-3 animate-spin" />}
            {isAutoEditing ? "running..." : "Run Auto-Edit"}
          </button>
        </div>
      </div>
    </div>
  );
}
