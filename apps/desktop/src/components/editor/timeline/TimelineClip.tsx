import { useRef } from "react";
import { Sparkles, ChevronLeft, ChevronRight } from "lucide-react";
import { ClipThumb } from "@/components/atoms/ClipThumb";
import { Waveform } from "@/components/atoms/Waveform";
import { fmtTime } from "@/lib/time";
import { cn } from "@/lib/utils";
import { useEditorStore } from "@/stores/editor-store";
import type { TrackKind, TransitionKind } from "@/types/timeline";

const TRANSITION_LABELS: Record<TransitionKind, string> = {
  cut: "Cut",
  dissolve: "Dissolve",
  "dip-to-black": "Dip to black",
  push: "Push",
  wipe: "Wipe",
};

const TRANSITION_FROM_EFFECT: Record<string, TransitionKind> = {
  "Cross Dissolve": "dissolve",
  "Dip to Black": "dip-to-black",
  Push: "push",
  Wipe: "wipe",
  Iris: "wipe",
};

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
  transitionIn?: TransitionKind;
  transitionOut?: TransitionKind;
  onClick?: () => void;
  draggable?: boolean;
  start?: number;
  total?: number;
  viewport?: readonly [number, number];
  snap?: boolean;
  snapTargets?: readonly number[];
  onMove?: (newStartSec: number) => void;
  clipIn?: number;
  clipOut?: number;
  sourceDuration?: number;
  onTrim?: (newIn: number, newOut: number) => void;
  onContextMenuRequest?: (x: number, y: number) => void;
}

export function TimelineClip({
  id,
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
  transitionIn,
  transitionOut,
  onClick,
  draggable = false,
  start,
  total,
  viewport,
  snap = false,
  snapTargets,
  onMove,
  clipIn,
  clipOut,
  sourceDuration,
  onTrim,
  onContextMenuRequest,
}: TimelineClipProps) {
  const isCaption = kind === "captions";
  const isAudio = kind === "audio" || kind === "music";
  const isImage = kind === "image";
  const frames = isAudio || isCaption ? 0 : Math.max(1, Math.floor(duration / 6));
  const showIn = transitionIn && transitionIn !== "cut";
  const showOut = transitionOut && transitionOut !== "cut";
  const dragRef = useRef<{
    startClientX: number;
    startSec: number;
    secPerPx: number;
    moved: boolean;
  } | null>(null);
  const trimRef = useRef<{
    edge: "left" | "right";
    startClientX: number;
    startIn: number;
    startOut: number;
    secPerPx: number;
  } | null>(null);

  const canTrim =
    onTrim != null &&
    clipIn != null &&
    clipOut != null &&
    total != null &&
    viewport != null &&
    !placeholder;

  function startTrim(
    e: React.PointerEvent<HTMLDivElement>,
    edge: "left" | "right",
  ) {
    if (!canTrim || clipIn == null || clipOut == null || total == null || !viewport) return;
    const trackEl = e.currentTarget.parentElement?.parentElement;
    if (!trackEl) return;
    const rect = trackEl.getBoundingClientRect();
    if (rect.width <= 0) return;
    const span = (viewport[1] - viewport[0]) * total;
    if (span <= 0) return;
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    trimRef.current = {
      edge,
      startClientX: e.clientX,
      startIn: clipIn,
      startOut: clipOut,
      secPerPx: span / rect.width,
    };
  }

  function moveTrim(e: React.PointerEvent<HTMLDivElement>) {
    const t = trimRef.current;
    if (!t || !onTrim) return;
    const dx = e.clientX - t.startClientX;
    const ds = dx * t.secPerPx;
    if (t.edge === "left") {
      let nextIn = t.startIn + ds;
      if (snap) nextIn = Math.round(nextIn * 4) / 4;
      nextIn = Math.max(0, Math.min(t.startOut - 0.1, nextIn));
      onTrim(nextIn, t.startOut);
    } else {
      let nextOut = t.startOut + ds;
      if (snap) nextOut = Math.round(nextOut * 4) / 4;
      const maxOut = sourceDuration ?? t.startOut + 600;
      nextOut = Math.max(t.startIn + 0.1, Math.min(maxOut, nextOut));
      onTrim(t.startIn, nextOut);
    }
  }

  function endTrim(e: React.PointerEvent<HTMLDivElement>) {
    trimRef.current = null;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
  }

  function handlePointerDown(e: React.PointerEvent<HTMLButtonElement>) {
    if (!draggable || !onMove || start == null || total == null || !viewport) return;
    const parent = e.currentTarget.parentElement;
    if (!parent) return;
    const rect = parent.getBoundingClientRect();
    if (rect.width <= 0) return;
    const span = (viewport[1] - viewport[0]) * total;
    if (span <= 0) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    useEditorStore.getState().beginDragSnapshot();
    dragRef.current = {
      startClientX: e.clientX,
      startSec: start,
      secPerPx: span / rect.width,
      moved: false,
    };
  }

  function handlePointerMove(e: React.PointerEvent<HTMLButtonElement>) {
    const d = dragRef.current;
    if (!d) return;
    const dx = e.clientX - d.startClientX;
    if (!d.moved && Math.abs(dx) > 4) d.moved = true;
    if (d.moved && onMove) {
      let next = d.startSec + dx * d.secPerPx;
      const tolSec = 8 * d.secPerPx;
      let snapped = false;
      if (snapTargets && snapTargets.length > 0) {
        const nextEnd = next + duration;
        let best: { delta: number; abs: number } | null = null;
        for (const t of snapTargets) {
          const dStart = t - next;
          if (Math.abs(dStart) <= tolSec && (!best || Math.abs(dStart) < best.abs)) {
            best = { delta: dStart, abs: Math.abs(dStart) };
          }
          const dEnd = t - nextEnd;
          if (Math.abs(dEnd) <= tolSec && (!best || Math.abs(dEnd) < best.abs)) {
            best = { delta: dEnd, abs: Math.abs(dEnd) };
          }
        }
        if (best) {
          next = next + best.delta;
          snapped = true;
        }
      }
      if (!snapped && snap) next = Math.round(next * 4) / 4;
      onMove(Math.max(0, next));
    }
  }

  function handlePointerUp(e: React.PointerEvent<HTMLButtonElement>) {
    const d = dragRef.current;
    dragRef.current = null;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    if (d?.moved) {
      useEditorStore.getState().endDragSnapshot();
    } else if (d && !d.moved && onClick) {
      onClick();
    }
  }

  function handleClick(e: React.MouseEvent<HTMLButtonElement>) {
    if (draggable) {
      e.preventDefault();
      return;
    }
    onClick?.();
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      onDragOver={(e) => {
        const types = Array.from(e.dataTransfer.types);
        if (types.includes("text/effect-name")) {
          e.preventDefault();
          e.stopPropagation();
          e.dataTransfer.dropEffect = "copy";
        }
      }}
      onDrop={(e) => {
        const name = e.dataTransfer.getData("text/effect-name");
        const ekind = e.dataTransfer.getData("text/effect-kind");
        if (!name) return;
        e.preventDefault();
        e.stopPropagation();
        const store = useEditorStore.getState();
        if (ekind === "transition") {
          const transition = TRANSITION_FROM_EFFECT[name] ?? "dissolve";
          store.setClipTransition(id, "out", transition);
        } else if (name === "Lumetri Color" || name === "Curves" || name === "Levels") {
          store.setWorkspace("color");
          store.selectClip(id);
        } else if (ekind === "ai" || name === "Auto reframe" || name === "Scene fill") {
          store.toggleAITools();
          store.selectClip(id);
        } else {
          store.selectClip(id);
        }
        store.pushRecentAction({
          id: `eff-drop-${name}-${Date.now()}`,
          label: `${name} -> ${id.slice(0, 6)}`,
          icon: "sparkles",
        });
      }}
      onContextMenu={(e) => {
        if (!onContextMenuRequest) return;
        e.preventDefault();
        e.stopPropagation();
        onContextMenuRequest(e.clientX, e.clientY);
      }}
      className="absolute overflow-hidden rounded-[1px] text-left"
      style={{
        left,
        width,
        top: 1,
        height,
        cursor: draggable ? "grab" : "pointer",
        transition: "box-shadow 100ms",
        zIndex: selected ? 2 : 1,
        touchAction: "none",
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
      {showIn && transitionIn && (
        <span
          title={`In: ${TRANSITION_LABELS[transitionIn]}`}
          className="pointer-events-none absolute left-0 top-1/2 flex -translate-y-1/2 items-center justify-center rounded-sm bg-accent/90 text-white"
          style={{ width: 10, height: 10 }}
        >
          <ChevronLeft className="size-2.5" strokeWidth={3} />
        </span>
      )}
      {showOut && transitionOut && (
        <span
          title={`Out: ${TRANSITION_LABELS[transitionOut]}`}
          className="pointer-events-none absolute right-0 top-1/2 flex -translate-y-1/2 items-center justify-center rounded-sm bg-accent/90 text-white"
          style={{ width: 10, height: 10 }}
        >
          <ChevronRight className="size-2.5" strokeWidth={3} />
        </span>
      )}
      {canTrim && (
        <>
          <div
            role="presentation"
            onPointerDown={(e) => startTrim(e, "left")}
            onPointerMove={moveTrim}
            onPointerUp={endTrim}
            onPointerCancel={endTrim}
            className="absolute left-0 top-0 h-full"
            style={{
              width: 7,
              cursor: "ew-resize",
              touchAction: "none",
              zIndex: 3,
              background: selected
                ? "linear-gradient(to right, rgba(74,158,255,0.55), rgba(74,158,255,0))"
                : "transparent",
            }}
          />
          <div
            role="presentation"
            onPointerDown={(e) => startTrim(e, "right")}
            onPointerMove={moveTrim}
            onPointerUp={endTrim}
            onPointerCancel={endTrim}
            className="absolute right-0 top-0 h-full"
            style={{
              width: 7,
              cursor: "ew-resize",
              touchAction: "none",
              zIndex: 3,
              background: selected
                ? "linear-gradient(to left, rgba(74,158,255,0.55), rgba(74,158,255,0))"
                : "transparent",
            }}
          />
        </>
      )}
    </button>
  );
}
