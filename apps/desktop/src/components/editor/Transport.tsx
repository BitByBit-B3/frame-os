import { useState } from "react";
import {
  SkipBack,
  SkipForward,
  StepBack,
  StepForward,
  Play,
  Pause,
  Repeat,
  Mic,
  Maximize2,
  ChevronDown,
} from "lucide-react";
import { useEditorStore } from "@/stores/editor-store";
import { LiveMeter } from "@/components/atoms/LiveMeter";
import { fmtTC } from "@/lib/time";
import { cn } from "@/lib/utils";

const STEP_SECONDS = 1;
const SPEED_OPTIONS: ReadonlyArray<string> = ["0.25x", "0.5x", "1x", "1.5x", "2x"];
const QUALITY_OPTIONS: ReadonlyArray<string> = ["Full", "Half", "Quarter", "Auto"];

export function Transport() {
  const playhead = useEditorStore((s) => s.playhead);
  const setPlayhead = useEditorStore((s) => s.setPlayhead);
  const isPlaying = useEditorStore((s) => s.isPlaying);
  const setPlaying = useEditorStore((s) => s.setPlaying);
  const timeline = useEditorStore((s) => s.timeline);
  const inPoint = useEditorStore((s) => s.inPoint);
  const outPoint = useEditorStore((s) => s.outPoint);
  const setInPoint = useEditorStore((s) => s.setInPoint);
  const setOutPoint = useEditorStore((s) => s.setOutPoint);
  const [loopOn, setLoopOn] = useState(false);
  const [audioScrubOn, setAudioScrubOn] = useState(true);
  const [speed, setSpeed] = useState<string>("1x");
  const [quality, setQuality] = useState<string>("Full");

  function toggleFullscreen() {
    if (typeof document === "undefined") return;
    if (document.fullscreenElement) {
      void document.exitFullscreen?.();
    } else {
      void document.documentElement.requestFullscreen?.();
    }
  }

  const duration = timeline?.duration ?? 0;
  const clamp = (n: number) => Math.max(0, Math.min(duration, n));

  return (
    <div className="flex h-14 shrink-0 items-center gap-3.5 border-t border-hairline bg-toolbar px-3">
      <div
        className="min-w-[110px] rounded-sm px-2.5 py-1.5 text-center font-mono text-[13px] tracking-wider text-accent"
        style={{
          background: "#0a0a0c",
          textShadow: "0 0 4px rgba(74,158,255,0.4)",
        }}
      >
        {fmtTC(playhead)}
      </div>

      <div className="flex items-center gap-0.5">
        <JogButton title="Home" onClick={() => setPlayhead(0)}>
          <SkipBack className="size-3.5" />
        </JogButton>
        <JogButton
          title="Step back"
          onClick={() => setPlayhead(clamp(playhead - STEP_SECONDS))}
        >
          <StepBack className="size-3.5" />
        </JogButton>
        <button
          type="button"
          onClick={() => setPlaying(!isPlaying)}
          className={cn(
            "mx-0.5 grid h-7 w-9 place-items-center rounded-sm transition-colors",
            isPlaying
              ? "bg-accent text-white"
              : "bg-panel-3 text-fg-default hover:bg-panel-4",
          )}
        >
          {isPlaying ? (
            <Pause className="size-3.5" fill="currentColor" />
          ) : (
            <Play className="size-3.5" fill="currentColor" />
          )}
        </button>
        <JogButton
          title="Step forward"
          onClick={() => setPlayhead(clamp(playhead + STEP_SECONDS))}
        >
          <StepForward className="size-3.5" />
        </JogButton>
        <JogButton title="End" onClick={() => setPlayhead(duration)}>
          <SkipForward className="size-3.5" />
        </JogButton>
        <span className="mx-1.5 h-[18px] w-px bg-hairline" />
        <JogButton
          title={loopOn ? "Loop on" : "Loop off"}
          active={loopOn}
          onClick={() => setLoopOn((v) => !v)}
        >
          <Repeat className="size-3.5" />
        </JogButton>
        <JogButton
          title={audioScrubOn ? "Audio scrub on" : "Audio scrub off"}
          active={audioScrubOn}
          onClick={() => setAudioScrubOn((v) => !v)}
        >
          <Mic className="size-3.5" />
        </JogButton>
      </div>

      <div className="flex gap-1">
        <BracketButton
          title={
            inPoint != null
              ? `Mark in (I) - currently ${fmtTC(inPoint)}`
              : "Mark in (I)"
          }
          active={inPoint != null}
          onClick={() => setInPoint(playhead)}
        >
          {"{ I"}
        </BracketButton>
        <BracketButton
          title={
            outPoint != null
              ? `Mark out (O) - currently ${fmtTC(outPoint)}`
              : "Mark out (O)"
          }
          active={outPoint != null}
          onClick={() => setOutPoint(playhead)}
        >
          {"O }"}
        </BracketButton>
      </div>

      <div className="flex-1" />

      <div className="flex items-center gap-1">
        <span className="text-[10px] text-fg-muted">Speed</span>
        <SelectButton
          value={speed}
          options={SPEED_OPTIONS}
          onChange={setSpeed}
          ariaLabel="Playback speed"
        />
      </div>

      <div className="flex items-center gap-1">
        <span className="text-[10px] text-fg-muted">Q</span>
        <SelectButton
          value={quality}
          options={QUALITY_OPTIONS}
          onChange={setQuality}
          ariaLabel="Preview quality"
        />
      </div>

      <JogButton title="Fullscreen" onClick={toggleFullscreen}>
        <Maximize2 className="size-3.5" />
      </JogButton>

      <span className="h-7 w-px bg-hairline" />

      <div className="flex flex-col items-center gap-0.5">
        <div className="flex gap-0.5">
          <LiveMeter width={6} height={36} seed={1} />
          <LiveMeter width={6} height={36} seed={2.3} />
        </div>
        <span className="font-mono text-[8px] text-fg-muted">-12dB</span>
      </div>
    </div>
  );
}

interface ChildButtonProps {
  children: React.ReactNode;
  onClick?: () => void;
  title?: string;
  active?: boolean;
}

function JogButton({ children, onClick, title, active }: ChildButtonProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      title={title}
      className={cn(
        "grid h-6 w-6 place-items-center rounded-sm transition-colors",
        active
          ? "bg-accent-soft text-accent"
          : "text-fg-muted hover:bg-panel-3 hover:text-fg-default",
      )}
    >
      {children}
    </button>
  );
}

interface BracketButtonProps extends ChildButtonProps {
  active?: boolean;
}

function BracketButton({ children, title, onClick, active }: BracketButtonProps) {
  return (
    <button
      type="button"
      title={title}
      onClick={onClick}
      className={cn(
        "inline-flex h-5 min-w-[22px] items-center justify-center rounded-sm px-1.5 font-mono text-[10px] transition-colors",
        active
          ? "bg-accent text-white hover:bg-accent-hover"
          : "bg-panel-2 text-fg-default hover:bg-panel-3",
      )}
    >
      {children}
    </button>
  );
}

interface SelectButtonProps {
  value: string;
  options: ReadonlyArray<string>;
  onChange: (next: string) => void;
  ariaLabel: string;
}

function SelectButton({ value, options, onChange, ariaLabel }: SelectButtonProps) {
  return (
    <div className="relative inline-flex h-5 items-center gap-1 rounded-sm bg-panel-2 px-1.5 text-[10px] text-fg-default transition-colors hover:bg-panel-3">
      <span>{value}</span>
      <ChevronDown className="size-2.5" />
      <select
        aria-label={ariaLabel}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="absolute inset-0 cursor-pointer opacity-0"
      >
        {options.map((opt) => (
          <option key={opt} value={opt}>
            {opt}
          </option>
        ))}
      </select>
    </div>
  );
}
