import { useState } from "react";
import { Sparkles, Upload, ArrowRight, CircleCheck } from "lucide-react";
import { Kbd } from "@/components/atoms/Kbd";
import { useEditorStore } from "@/stores/editor-store";
import { cn } from "@/lib/utils";

interface OnboardingCard {
  title: string;
  body: string;
  art: () => JSX.Element;
}

const CARDS: ReadonlyArray<OnboardingCard> = [
  {
    title: "Welcome to FrameOS",
    body: "A chat-first AI video editor. Talk to it like you'd talk to an editor sitting next to you.",
    art: () => <ChatArt />,
  },
  {
    title: "Drop a video",
    body: "FrameOS analyzes the whole thing — transcript, chapters, retention — in under 60 seconds.",
    art: () => <DropArt />,
  },
  {
    title: "Try a prompt",
    body: "Ask for what you want. The timeline updates as it works. Cmd+Z reverts anything.",
    art: () => <ResultArt />,
  },
];

export function Onboarding() {
  const [step, setStep] = useState(0);
  const setCurrentView = useEditorStore((s) => s.setCurrentView);
  const card = CARDS[step];

  if (!card) return null;

  return (
    <div className="relative flex h-screen w-screen items-center justify-center bg-canvas text-fg-default">
      <button
        type="button"
        onClick={() => setCurrentView("splash")}
        className="absolute right-3 top-3 z-10 text-[11px] text-fg-muted transition-colors hover:text-fg-strong"
      >
        Skip
      </button>
      <div className="flex w-[460px] flex-col gap-3.5">
        <div className="flex flex-col items-center gap-3.5 rounded-md border border-hairline bg-panel px-5 py-5 text-center">
          <div className="mt-1 text-[18px] font-bold tracking-tight text-fg-strong">
            {card.title}
          </div>
          <div className="h-[140px] w-full">{card.art()}</div>
          <div className="max-w-[340px] text-[12px] leading-relaxed text-fg-muted">
            {card.body}
          </div>
        </div>

        <div className="flex items-center justify-center gap-1.5">
          {CARDS.map((_, index) => (
            <div
              key={index}
              style={{
                width: index === step ? 18 : 5,
                height: 5,
              }}
              className={cn(
                "rounded-full transition-all duration-200",
                index === step ? "bg-accent" : "bg-panel-3",
              )}
            />
          ))}
        </div>

        <div className="flex justify-center gap-1.5">
          {step > 0 && (
            <button
              type="button"
              onClick={() => setStep(step - 1)}
              className="inline-flex h-6 items-center gap-1 rounded-sm border border-hairline bg-panel-2 px-2.5 text-[11px] text-fg-default transition-colors hover:bg-panel-3"
            >
              Back
            </button>
          )}
          {step < CARDS.length - 1 ? (
            <button
              type="button"
              onClick={() => setStep(step + 1)}
              className="inline-flex h-6 items-center gap-1 rounded-sm border border-accent bg-accent px-2.5 text-[11px] font-medium text-white transition-colors hover:bg-accent-hover"
            >
              Next
              <ArrowRight className="size-3" />
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setCurrentView("splash")}
              className="inline-flex h-6 items-center gap-1 rounded-sm border border-accent bg-accent px-2.5 text-[11px] font-medium text-white transition-colors hover:bg-accent-hover"
            >
              <Sparkles className="size-3" />
              Get started
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

function ChatArt() {
  return (
    <div className="flex h-full w-full flex-col gap-2 border border-hairline bg-panel-2 px-3.5 py-3.5 text-left">
      <div className="flex gap-1.5">
        <div className="grid size-[18px] place-items-center rounded-sm bg-accent-soft text-accent">
          <Sparkles className="size-2.5" />
        </div>
        <div className="border border-hairline bg-panel-3 px-2 py-1 text-[10.5px]">
          What would you like to edit?
        </div>
      </div>
      <div className="ml-auto max-w-[80%]">
        <div className="border border-accent bg-accent-soft px-2 py-1 text-[10.5px] text-accent">
          Make a 60-second viral hook
        </div>
      </div>
      <div className="flex gap-1.5">
        <div className="grid size-[18px] place-items-center rounded-sm bg-accent-soft text-accent">
          <Sparkles className="size-2.5" />
        </div>
        <div className="text-[10.5px]">On it — analyzing</div>
      </div>
    </div>
  );
}

function DropArt() {
  return (
    <div className="flex h-full w-full flex-col items-center justify-center gap-2 border-2 border-dashed border-accent bg-accent-soft">
      <Upload className="size-6 text-accent" />
      <div className="text-[11.5px] font-medium text-fg-strong">Drop video here</div>
      <div className="font-mono text-[9.5px] text-fg-muted">MP4 · MOV · MKV</div>
    </div>
  );
}

function ResultArt() {
  return (
    <div className="flex h-full w-full flex-col gap-1.5 border border-hairline bg-panel-2 px-3.5 py-3.5 text-left">
      <div className="flex gap-1.5">
        <div className="grid size-[18px] place-items-center rounded-sm bg-accent-soft text-accent">
          <Sparkles className="size-2.5" />
        </div>
        <div className="flex-1 border border-hairline bg-panel-3 px-2 py-1 font-mono text-[9.5px]">
          <div className="flex items-center gap-1 text-success">
            <CircleCheck className="size-2.5" />
            <span>build_timeline</span>
          </div>
          <div className="text-fg-muted">10 clips · 12:16</div>
        </div>
      </div>
      <div className="flex items-center gap-1.5 text-[10.5px]">
        <div className="grid size-[18px] place-items-center rounded-sm bg-accent-soft text-accent">
          <Sparkles className="size-2.5" />
        </div>
        <span>Done.</span>
        <Kbd>⌘Z</Kbd>
        <span>to undo.</span>
      </div>
    </div>
  );
}
