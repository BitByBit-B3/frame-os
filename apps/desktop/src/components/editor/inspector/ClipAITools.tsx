import { Scissors, Sparkles, Image as ImageIcon, Mic, ArrowRight } from "lucide-react";
import type { LucideIcon } from "lucide-react";

interface Suggestion {
  id: string;
  icon: LucideIcon;
  label: string;
  sub: string;
  priority: "high" | "mid" | "low";
}

const SUGGESTIONS: readonly Suggestion[] = [
  {
    id: "suggest-cut",
    icon: Scissors,
    label: "Trim long pause",
    sub: "0:14 -> 0:16 . 2s silence",
    priority: "high",
  },
  {
    id: "suggest-broll",
    icon: Sparkles,
    label: "Generate b-roll",
    sub: "Veo . cinematic match",
    priority: "mid",
  },
  {
    id: "suggest-color",
    icon: ImageIcon,
    label: "Color match neighbor",
    sub: "Borrows V1-2 grade",
    priority: "mid",
  },
  {
    id: "suggest-enhance",
    icon: Mic,
    label: "Enhance speech",
    sub: "Background hum detected",
    priority: "low",
  },
];

export function ClipAITools() {
  return (
    <div className="flex flex-col gap-1 rounded-sm border border-accent bg-panel-2 px-2 pb-1.5 pt-2">
      <div className="mb-0.5 flex items-center gap-1.5">
        <Sparkles className="size-2.5 text-accent" />
        <span className="text-[9.5px] font-bold uppercase tracking-[0.06em] text-accent">
          AI Suggestions . 4
        </span>
      </div>
      {SUGGESTIONS.map((s) => {
        const Icon = s.icon;
        return (
          <button
            key={s.id}
            type="button"
            className="flex items-center gap-1.5 rounded-xs border border-transparent bg-transparent p-1 text-left transition-colors hover:border-hairline hover:bg-panel-3"
          >
            <Icon
              className={
                s.priority === "high"
                  ? "size-3 shrink-0 text-accent"
                  : "size-3 shrink-0 text-fg-muted"
              }
            />
            <div className="min-w-0 flex-1">
              <div className="text-[10.5px] font-medium text-fg-default">{s.label}</div>
              <div className="truncate text-[9px] text-fg-subtle">{s.sub}</div>
            </div>
            <ArrowRight className="size-3 text-fg-faint" />
          </button>
        );
      })}
    </div>
  );
}
