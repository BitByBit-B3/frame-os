import { Sparkles } from "lucide-react";

export type GenKind = "video" | "image" | "music";

export interface GenCardData {
  id: string;
  kind: GenKind;
  label: string;
  prompt: string;
  elapsedSeconds: number;
  estimatedRemainingSeconds: number;
  done?: boolean;
}

interface GenCardProps {
  card: GenCardData;
  onCancel?: () => void;
}

export function GenCard({ card, onCancel }: GenCardProps) {
  return (
    <div className="flex gap-2 rounded-sm border border-gen bg-panel-2 p-2">
      <div
        className="grid size-[41px] shrink-0 place-items-center animate-nle-shimmer"
        style={{
          width: 72,
          height: 41,
          background:
            "linear-gradient(90deg, #28203a, #4a3070, #28203a)",
          backgroundSize: "200% 100%",
        }}
      >
        <Sparkles className="size-3.5 text-white" />
      </div>
      <div className="min-w-0 flex-1">
        <div className="text-[11px] font-medium text-fg-strong">
          {card.done ? "Generated" : "Generating"} · {card.label}
        </div>
        <div className="mt-px truncate font-mono text-[9.5px] text-fg-muted">
          {"“"}
          {card.prompt}
          {"”"}
        </div>
        <div className="mt-1 flex items-center gap-1.5">
          <span className="font-mono text-[9.5px] text-gen">
            {card.elapsedSeconds}s
            {!card.done && ` · ~${card.estimatedRemainingSeconds}s left`}
          </span>
          <div className="flex-1" />
          {!card.done && onCancel && (
            <button
              type="button"
              onClick={onCancel}
              className="h-4 rounded-sm bg-panel-3 px-1.5 text-[9.5px] text-fg-muted hover:bg-panel-4 hover:text-fg-default"
            >
              Cancel
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
