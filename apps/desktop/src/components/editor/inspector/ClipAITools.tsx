import { useState } from "react";
import { Sparkles, Play, Loader2, CircleAlert } from "lucide-react";
import { apiClient } from "@/lib/api";
import { useEditorStore } from "@/stores/editor-store";

interface AnalysisSuggestion {
  label: string;
  detail: string;
}

export function ClipAITools() {
  const activeAssetId = useEditorStore((s) => s.activeAssetId);
  const [running, setRunning] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [suggestions, setSuggestions] = useState<AnalysisSuggestion[]>([]);

  async function runAnalysis() {
    if (!activeAssetId || running) return;
    setError(null);
    setRunning(true);
    try {
      const response = await apiClient.indexAsset(activeAssetId, {
        includeFrames: true,
        frameIntervalSeconds: 5,
      });
      const sample = response.sample.slice(0, 4);
      const built: AnalysisSuggestion[] = sample.map((s) => ({
        label: `${s.kind} @ ${s.timestamp.toFixed(1)}s`,
        detail: s.text.slice(0, 120),
      }));
      if (built.length === 0) {
        built.push({
          label: "indexed",
          detail: `${response.frames_indexed} frames, ${response.transcript_segments_indexed} transcript segments`,
        });
      }
      setSuggestions(built);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setRunning(false);
    }
  }

  return (
    <div className="flex flex-col gap-1 rounded-sm bg-accent-soft px-2 pb-1.5 pt-2">
      <div className="mb-0.5 flex items-center gap-1.5">
        <Sparkles className="size-2.5 text-accent" />
        <span className="text-[9.5px] font-bold uppercase tracking-[0.06em] text-accent">
          AI Suggestions
        </span>
      </div>
      {suggestions.length === 0 && !error && (
        <div className="py-1 text-[10px] text-fg-muted">
          {activeAssetId
            ? "No analysis has run on this clip yet."
            : "Select an asset first."}
        </div>
      )}
      {suggestions.length > 0 && (
        <div className="flex flex-col gap-1 py-0.5">
          {suggestions.map((s, i) => (
            <div key={i} className="rounded-sm bg-panel-3 px-1.5 py-1 text-[10px]">
              <div className="font-mono text-[9px] uppercase tracking-wider text-fg-subtle">
                {s.label}
              </div>
              <div className="text-fg-default">{s.detail}</div>
            </div>
          ))}
        </div>
      )}
      {error && (
        <div className="flex items-center gap-1 rounded-sm border border-danger/40 bg-[rgba(225,96,96,0.12)] px-1.5 py-1 text-[10px] text-danger">
          <CircleAlert className="size-2.5" />
          <span>{error}</span>
        </div>
      )}
      <button
        type="button"
        onClick={() => void runAnalysis()}
        disabled={!activeAssetId || running}
        className="inline-flex h-6 w-full items-center justify-center gap-1 rounded-sm bg-accent px-2 text-[10.5px] font-medium text-white hover:bg-accent-hover disabled:cursor-not-allowed disabled:opacity-50"
      >
        {running ? (
          <Loader2 className="size-2.5 animate-spin" />
        ) : (
          <Play className="size-2.5" />
        )}
        {running ? "Running..." : "Run analysis"}
      </button>
    </div>
  );
}
