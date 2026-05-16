import { Sparkles } from "lucide-react";
import { ClipThumb } from "@/components/atoms/ClipThumb";
import { Waveform } from "@/components/atoms/Waveform";
import { fmtTime } from "@/lib/time";
import { cn } from "@/lib/utils";
import type { TrackKind } from "@/types/timeline";

interface TimelineClipProps {
  id: string;
  kind: TrackKind;
  label: string;
  duration: number;
  left: string;
  width: string;
  height: number;
  palette: number;
  selected?: boolean;
  placeholder?: boolean;
  waveformKind?: "speech" | "music" | "sfx";
  ducked?: boolean;
  onClick?: () => void;
}

export function TimelineClip({
  kind,
  label,
  duration,
  left,
  width,
  height,
  palette,
  selected,
  placeholder,
  waveformKind = "speech",
  ducked,
  onClick,
}: TimelineClipProps) {
  const isCaption = kind === "captions";
  const isAudio = kind === "audio" || kind === "music";
  const isImage = kind === "image";
  const frames = isAudio || isCaption ? 0 : Math.max(1, Math.floor(duration / 6));

  return (
    <button
      type="button"
      onClick={onClick}
      className="absolute overflow-hidden rounded-[1px] text-left"
      style={{
        left,
        width,
        top: 1,
        height,
        cursor: "pointer",
        transition: "box-shadow 100ms",
        zIndex: selected ? 2 : 1,
        boxShadow: selected
          ? "inset 0 0 0 1.5px var(--accent), 0 0 0 1px var(--accent)"
          : placeholder
            ? "inset 0 0 0 1px var(--gen)"
            : "inset 0 0 0 1px rgba(0,0,0,0.4)",
      }}
    >
      {isCaption ? (
        <div
          className="flex h-full w-full items-center overflow-hidden whitespace-nowrap border-l-2 border-accent px-1.5 py-0.5 text-[9.5px] text-fg-default"
          style={{
            background: "rgba(74,158,255,0.08)",
            textOverflow: "ellipsis",
          }}
        >
          {label}
        </div>
      ) : isAudio ? (
        <div
          className="flex h-full w-full items-center justify-center overflow-hidden px-1 py-0.5"
          style={{
            background:
              waveformKind === "music"
                ? "#1c2840"
                : waveformKind === "sfx"
                  ? "#2c2616"
                  : "#16241a",
          }}
        >
          <Waveform
            kind={waveformKind}
            width={Math.max(40, parseFloat(width) * 4 || 200)}
            height={Math.max(0, height - 4)}
            color={
              waveformKind === "music"
                ? "rgba(74,158,255,0.7)"
                : waveformKind === "sfx"
                  ? "rgba(230,162,60,0.85)"
                  : "rgba(78,192,122,0.65)"
            }
            ducked={ducked}
          />
        </div>
      ) : placeholder ? (
        <div
          className={cn(
            "flex h-full w-full flex-col items-center justify-center gap-px border-l-2 text-white",
          )}
          style={{
            background:
              "linear-gradient(90deg, #28203a, #3a2c54, #28203a)",
            backgroundSize: "200% 100%",
            animation: "nle-shimmer 1.6s linear infinite",
            borderColor: "var(--gen)",
            fontSize: 9,
          }}
        >
          <div className="flex items-center gap-1">
            <Sparkles className="size-2.5" />
            <span className="font-medium">veo · {fmtTime(duration)}</span>
          </div>
          <span className="font-mono text-[8px] opacity-60">
            {Math.round(duration)}s
          </span>
        </div>
      ) : (
        <>
          <ClipThumb
            palette={palette}
            count={frames}
            style={{ width: "100%", height: "100%" }}
          />
          {height >= 28 && (
            <div
              className="pointer-events-none absolute left-1 right-1 top-0.5 overflow-hidden whitespace-nowrap font-mono text-[9.5px] font-medium text-white/90"
              style={{
                textShadow: "0 1px 2px rgba(0,0,0,0.7)",
                textOverflow: "ellipsis",
                letterSpacing: "-0.005em",
              }}
            >
              {isImage ? "img · " : ""}
              {label}
            </div>
          )}
          {height >= 32 && (
            <div className="pointer-events-none absolute bottom-px right-1 font-mono text-[8.5px] text-white/60">
              {fmtTime(duration)}
            </div>
          )}
        </>
      )}
    </button>
  );
}
