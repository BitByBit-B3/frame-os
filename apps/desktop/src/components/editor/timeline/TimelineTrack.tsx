import { Eye, EyeOff, Grip, Lock, Unlock } from "lucide-react";
import { LiveMeter } from "@/components/atoms/LiveMeter";
import { useEditorStore } from "@/stores/editor-store";
import { cn } from "@/lib/utils";
import { TimelineClip } from "./TimelineClip";
import type {
  BRollSlot,
  Caption,
  Clip,
  ImageStill,
  MusicSlot,
  TrackKind,
  TransitionKind,
} from "@/types/timeline";

interface TrackItem {
  id: string;
  start: number;
  duration: number;
  label: string;
  palette: number;
  placeholder?: boolean;
  waveformKind?: "speech" | "music" | "sfx";
  ducked?: boolean;
  transitionIn?: TransitionKind;
  transitionOut?: TransitionKind;
  clipIn?: number;
  clipOut?: number;
  sourceDuration?: number;
  captionIndex?: number;
}

interface TimelineTrackProps {
  trackId: string;
  kind: TrackKind;
  primary?: boolean;
  sub?: string;
  height: number;
  dim?: boolean;
  headerWidth: number;
  total: number;
  viewport: readonly [number, number];
  items: readonly TrackItem[];
  selectedClipId: string | null;
  onSelect: (id: string) => void;
  onMoveClip?: (id: string, newStart: number) => void;
  onTrimClip?: (id: string, newIn: number, newOut: number) => void;
  onMoveCaption?: (captionIndex: number, newStart: number, newEnd: number) => void;
  onDropAsset?: (assetId: string, startSec: number) => void;
  onContextMenuClip?: (clipId: string, x: number, y: number) => void;
  snap?: boolean;
  snapTargets?: readonly number[];
  band?: boolean;
}

export function TimelineTrack({
  trackId,
  kind,
  primary,
  sub,
  height,
  dim,
  headerWidth,
  total,
  viewport,
  items,
  selectedClipId,
  onSelect,
  onMoveClip,
  onTrimClip,
  onMoveCaption,
  onDropAsset,
  onContextMenuClip,
  snap,
  snapTargets,
  band,
}: TimelineTrackProps) {
  const span = viewport[1] - viewport[0];
  const hidden = useEditorStore((s) => s.trackHidden[trackId] ?? false);
  const isVideoTrack = kind === "video" || kind === "broll" || kind === "image";

  return (
    <div
      className="flex border-b border-hairline-soft"
      style={{
        height,
        opacity: dim || hidden ? 0.4 : 1,
        transition: "height 200ms, opacity 200ms",
        background: band ? "rgba(255,255,255,0.012)" : "transparent",
      }}
    >
      <TrackHeader
        trackId={trackId}
        kind={kind}
        primary={primary}
        sub={sub}
        width={headerWidth}
        height={height}
      />
      <div
        className="relative flex-1 border-l border-hairline"
        style={{
          background: primary ? "#13131a" : "var(--bg-timeline)",
        }}
        onDragOver={(e) => {
          if (!onDropAsset || !isVideoTrack) return;
          if (Array.from(e.dataTransfer.types).includes("text/asset-id")) {
            e.preventDefault();
            e.dataTransfer.dropEffect = "copy";
          }
        }}
        onDrop={(e) => {
          if (!onDropAsset || !isVideoTrack) return;
          const assetId = e.dataTransfer.getData("text/asset-id");
          if (!assetId) return;
          e.preventDefault();
          const rect = e.currentTarget.getBoundingClientRect();
          if (rect.width <= 0 || total <= 0) return;
          const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
          const startSec = (viewport[0] + ratio * span) * total;
          onDropAsset(assetId, Math.max(0, startSec));
        }}
      >
        <div
          className="pointer-events-none absolute inset-0 opacity-50"
          style={{
            backgroundImage:
              "linear-gradient(to right, var(--hairline-soft) 1px, transparent 1px)",
            backgroundSize: "10% 100%",
          }}
        />

        {items.map((item) => {
          if (total <= 0) return null;
          const startRatio = (item.start / total - viewport[0]) / span;
          const endRatio = ((item.start + item.duration) / total - viewport[0]) / span;
          if (endRatio < 0 || startRatio > 1) return null;
          const left = `${Math.max(0, startRatio) * 100}%`;
          const width = `${Math.max(0, Math.min(1, endRatio) - Math.max(0, startRatio)) * 100}%`;
          const isCaptionItem = kind === "captions";
          const draggable =
            (isVideoTrack && onMoveClip != null && !item.placeholder) ||
            (isCaptionItem && onMoveCaption != null && item.captionIndex != null);
          const trimmable =
            !item.placeholder &&
            ((isVideoTrack &&
              onTrimClip != null &&
              item.clipIn != null &&
              item.clipOut != null) ||
              (isCaptionItem &&
                onMoveCaption != null &&
                item.captionIndex != null));
          const captionIdx = item.captionIndex;
          return (
            <TimelineClip
              key={item.id}
              id={item.id}
              kind={kind}
              label={item.label}
              duration={item.duration}
              left={left}
              width={width}
              height={height - 2}
              palette={item.palette}
              placeholder={item.placeholder}
              waveformKind={item.waveformKind}
              ducked={item.ducked}
              transitionIn={item.transitionIn}
              transitionOut={item.transitionOut}
              selected={item.id === selectedClipId}
              onClick={() => onSelect(item.id)}
              draggable={draggable}
              start={item.start}
              total={total}
              viewport={viewport}
              snap={snap}
              snapTargets={snapTargets}
              onMove={
                isCaptionItem && onMoveCaption && captionIdx != null
                  ? (newStart) =>
                      onMoveCaption(captionIdx, newStart, newStart + item.duration)
                  : draggable && onMoveClip
                    ? (s) => onMoveClip(item.id, s)
                    : undefined
              }
              clipIn={
                isCaptionItem ? item.start : item.clipIn
              }
              clipOut={
                isCaptionItem ? item.start + item.duration : item.clipOut
              }
              sourceDuration={
                isCaptionItem ? total : item.sourceDuration
              }
              onTrim={
                isCaptionItem && onMoveCaption && captionIdx != null
                  ? (i, o) => onMoveCaption(captionIdx, i, o)
                  : trimmable && onTrimClip
                    ? (i, o) => onTrimClip(item.id, i, o)
                    : undefined
              }
              onContextMenuRequest={
                onContextMenuClip && !item.placeholder
                  ? (x, y) => onContextMenuClip(item.id, x, y)
                  : undefined
              }
            />
          );
        })}
      </div>
    </div>
  );
}

interface TrackHeaderProps {
  trackId: string;
  kind: TrackKind;
  primary?: boolean;
  sub?: string;
  width: number;
  height: number;
}

function TrackHeader({
  trackId,
  kind,
  primary,
  sub,
  width,
  height,
}: TrackHeaderProps) {
  const isVideo = kind === "video" || kind === "broll" || kind === "image";
  const isAudio = kind === "audio" || kind === "music";
  const isCaption = kind === "captions";
  const labelColor = primary ? "text-fg-strong" : "text-fg-default";

  const hidden = useEditorStore((s) => s.trackHidden[trackId] ?? false);
  const muted = useEditorStore((s) => s.trackMuted[trackId] ?? false);
  const soloed = useEditorStore((s) => s.trackSoloed[trackId] ?? false);
  const locked = useEditorStore((s) => s.trackLocked[trackId] ?? false);
  const toggleHidden = useEditorStore((s) => s.toggleTrackHidden);
  const toggleMuted = useEditorStore((s) => s.toggleTrackMuted);
  const toggleSoloed = useEditorStore((s) => s.toggleTrackSoloed);
  const toggleLocked = useEditorStore((s) => s.toggleTrackLocked);

  return (
    <div
      className="flex shrink-0 items-center gap-1 border-r border-hairline bg-panel px-1.5 text-[10px]"
      style={{ width }}
    >
      <Grip className="size-2.5 shrink-0 cursor-grab text-fg-faint" />
      <span
        className={`w-[18px] shrink-0 font-mono text-[10px] font-semibold ${labelColor}`}
      >
        {trackId}
      </span>
      {sub ? (
        <span className="flex-1 truncate text-[9px] text-fg-subtle">{sub}</span>
      ) : (
        <span className="flex-1" />
      )}
      <div className="flex shrink-0 gap-px">
        {(isVideo || isCaption) && (
          <MicroButton
            title={hidden ? "Show" : "Hide"}
            active={hidden}
            onClick={() => toggleHidden(trackId)}
          >
            {hidden ? <EyeOff className="size-2" /> : <Eye className="size-2" />}
          </MicroButton>
        )}
        {isAudio && (
          <>
            <MicroButton
              title={muted ? "Unmute" : "Mute"}
              active={muted}
              onClick={() => toggleMuted(trackId)}
            >
              M
            </MicroButton>
            <MicroButton
              title={soloed ? "Unsolo" : "Solo"}
              active={soloed}
              onClick={() => toggleSoloed(trackId)}
            >
              S
            </MicroButton>
          </>
        )}
        <MicroButton
          title={locked ? "Unlock" : "Lock"}
          active={locked}
          onClick={() => toggleLocked(trackId)}
        >
          {locked ? <Lock className="size-2" /> : <Unlock className="size-2" />}
        </MicroButton>
      </div>
    </div>
  );
}

interface MicroButtonProps {
  children: React.ReactNode;
  title: string;
  active?: boolean;
  onClick?: () => void;
}

function MicroButton({ children, title, active, onClick }: MicroButtonProps) {
  return (
    <button
      type="button"
      title={title}
      onClick={onClick}
      className={cn(
        "grid h-3.5 w-3.5 place-items-center rounded-[2px] font-mono text-[8px] font-bold transition-colors",
        active
          ? "bg-accent text-white"
          : "bg-panel-2 text-fg-subtle hover:bg-panel-3 hover:text-fg-default",
      )}
    >
      {children}
    </button>
  );
}

export function buildClipItems(clips: readonly Clip[] | undefined): TrackItem[] {
  if (!clips) return [];
  return clips.map((c, i) => ({
    id: c.id,
    start: c.start,
    duration: Math.max(0, c.out - c.in),
    label: c.source?.split("/").pop() ?? c.id,
    palette: i,
    transitionIn: c.transition_in,
    transitionOut: c.transition_out,
    clipIn: c.in,
    clipOut: c.out,
  }));
}

export function buildCaptionItems(captions: readonly Caption[] | undefined): TrackItem[] {
  if (!captions) return [];
  return captions.map((c, i) => ({
    id: `c-${i}-${c.start}`,
    start: c.start,
    duration: Math.max(0, c.end - c.start),
    label: c.text,
    palette: 0,
    captionIndex: i,
  }));
}

export function buildBrollItems(slots: readonly BRollSlot[] | undefined): TrackItem[] {
  if (!slots) return [];
  return slots.map((s, i) => ({
    id: s.id,
    start: s.start,
    duration: s.duration,
    label: s.keyword ?? s.id,
    palette: 6 + i,
    placeholder: s.status === "pending" || s.status === "generating" || s.status === "fetching",
  }));
}

export function buildMusicItems(slots: readonly MusicSlot[] | undefined): TrackItem[] {
  if (!slots) return [];
  return slots.map((m, i) => ({
    id: `music-${i}`,
    start: m.start,
    duration: m.duration ?? 30,
    label: m.mood,
    palette: 4,
    waveformKind: "music",
    ducked: true,
  }));
}

export function buildImageItems(stills: readonly ImageStill[] | undefined): TrackItem[] {
  if (!stills) return [];
  return stills.map((s, i) => ({
    id: s.id,
    start: s.start,
    duration: s.duration,
    label: s.source.split("/").pop() ?? s.id,
    palette: 3 + i,
  }));
}
