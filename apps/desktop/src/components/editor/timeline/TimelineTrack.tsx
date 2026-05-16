import { Eye, Grip, Lock } from "lucide-react";
import { LiveMeter } from "@/components/atoms/LiveMeter";
import { TimelineClip } from "./TimelineClip";
import type {
  BRollSlot,
  Caption,
  Clip,
  ImageStill,
  MusicSlot,
  TrackKind,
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
}: TimelineTrackProps) {
  const span = viewport[1] - viewport[0];

  return (
    <div
      className="flex border-b border-hairline-soft"
      style={{
        height,
        opacity: dim ? 0.4 : 1,
        transition: "height 200ms, opacity 200ms",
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
              selected={item.id === selectedClipId}
              onClick={() => onSelect(item.id)}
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
      {isAudio && height >= 36 && (
        <LiveMeter width={20} height={Math.min(height - 14, 28)} seed={trackId.charCodeAt(1)} />
      )}
      <div className="flex shrink-0 gap-px">
        {isVideo && (
          <MicroButton title="Hide">
            <Eye className="size-2" />
          </MicroButton>
        )}
        {isAudio && (
          <>
            <MicroButton title="Mute">M</MicroButton>
            <MicroButton title="Solo">S</MicroButton>
          </>
        )}
        {isCaption && (
          <MicroButton title="Hide">
            <Eye className="size-2" />
          </MicroButton>
        )}
        <MicroButton title="Lock">
          <Lock className="size-2" />
        </MicroButton>
      </div>
    </div>
  );
}

function MicroButton({ children, title }: { children: React.ReactNode; title: string }) {
  return (
    <button
      type="button"
      title={title}
      className="grid h-3.5 w-3.5 place-items-center rounded-[2px] border border-hairline bg-panel-2 font-mono text-[8px] font-bold text-fg-subtle"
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
