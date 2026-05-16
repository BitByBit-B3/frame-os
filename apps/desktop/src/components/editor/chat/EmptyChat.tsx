import {
  Sparkles,
  Zap,
  Captions,
  Film,
  Image as ImageIcon,
  Gauge,
  Pin,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";

interface EmptyChatProps {
  onPick: (prompt: string) => void;
  assetLabel?: string;
  assetDurationLabel?: string;
}

const SUGGESTIONS: ReadonlyArray<{
  icon: LucideIcon;
  prompt: string;
}> = [
  { icon: Sparkles, prompt: "Auto-edit a 60-sec viral hook" },
  { icon: Zap, prompt: "Find the funniest moment" },
  { icon: Captions, prompt: "Add captions in viral style" },
  { icon: Film, prompt: "Generate b-roll for the intro" },
  { icon: ImageIcon, prompt: "Make 6 thumbnail variants" },
  { icon: Gauge, prompt: "Remove all silences over 1s" },
];

export function EmptyChat({ onPick, assetLabel, assetDurationLabel }: EmptyChatProps) {
  return (
    <div className="flex flex-col gap-3 pt-2.5">
      <div className="flex size-[30px] items-center justify-center rounded-sm bg-accent-soft text-accent">
        <Sparkles className="size-[15px]" />
      </div>
      <div>
        <div className="text-[14px] font-semibold tracking-tight text-fg-strong">
          How should we edit this?
        </div>
        <div className="mt-[3px] text-[11px] leading-snug text-fg-muted">
          {assetLabel ? (
            <>
              Indexed {assetDurationLabel ?? "your clip"} of{" "}
              <span className="font-mono text-fg-default">{assetLabel}</span>.
            </>
          ) : (
            "Upload a clip to start — try one below in the meantime."
          )}
        </div>
      </div>

      <div className="mt-0.5 text-[9px] font-semibold uppercase tracking-wider text-fg-subtle">
        Try one
      </div>
      <div className="flex flex-col gap-[3px]">
        {SUGGESTIONS.map(({ icon: Icon, prompt }) => (
          <button
            key={prompt}
            type="button"
            onClick={() => onPick(prompt)}
            className="flex items-center gap-2 rounded-sm border border-hairline bg-panel-2 px-[9px] py-1.5 text-left text-[11px] text-fg-default transition-colors hover:bg-panel-3"
          >
            <Icon className="size-[11px] text-accent" />
            {prompt}
          </button>
        ))}
      </div>

      <div className="mt-1.5 flex items-start gap-2 border border-hairline bg-panel-2 p-2 text-[10px] text-fg-muted">
        <Pin className="mt-0.5 size-3 text-accent" />
        <span>
          <span className="font-medium text-fg-default">Pin a clip</span> from the
          timeline to change just that part — the reference appears here with its
          thumbnail and timecode.
        </span>
      </div>
    </div>
  );
}
