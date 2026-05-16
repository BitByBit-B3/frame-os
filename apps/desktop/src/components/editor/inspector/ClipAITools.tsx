import { Sparkles, Play } from "lucide-react";

export function ClipAITools() {
  return (
    <div className="flex flex-col gap-1 rounded-sm border border-accent bg-panel-2 px-2 pb-1.5 pt-2">
      <div className="mb-0.5 flex items-center gap-1.5">
        <Sparkles className="size-2.5 text-accent" />
        <span className="text-[9.5px] font-bold uppercase tracking-[0.06em] text-accent">
          AI Suggestions
        </span>
      </div>
      <div className="py-1 text-[10px] text-fg-muted">
        No analysis has run on this clip yet.
      </div>
      <button
        type="button"
        className="inline-flex h-6 w-full items-center justify-center gap-1 rounded-sm border border-accent bg-accent-soft px-2 text-[10.5px] font-medium text-accent hover:bg-accent hover:text-white"
      >
        <Play className="size-2.5" />
        Run analysis
      </button>
    </div>
  );
}
