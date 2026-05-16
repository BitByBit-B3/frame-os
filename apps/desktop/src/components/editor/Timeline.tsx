import { useMemo, useState } from "react";
import { useEditorStore } from "@/stores/editor-store";
import { TimelineRuler } from "./timeline/TimelineRuler";
import { TimelineToolbar, type TimelineTool } from "./timeline/TimelineToolbar";
import {
  TimelineTrack,
  buildBrollItems,
  buildCaptionItems,
  buildClipItems,
  buildImageItems,
  buildMusicItems,
} from "./timeline/TimelineTrack";
import { TimelineMinimap } from "./timeline/TimelineMinimap";
import type { Clip, Track, TrackKind } from "@/types/timeline";

const HEADER_W = 124;

interface RowSpec {
  trackId: string;
  kind: TrackKind;
  primary?: boolean;
  sub?: string;
  height: number;
  dim?: boolean;
  items: ReturnType<typeof buildClipItems>;
}

export function Timeline() {
  const timeline = useEditorStore((s) => s.timeline);
  const project = useEditorStore((s) => s.project);
  const playhead = useEditorStore((s) => s.playhead);
  const setPlayhead = useEditorStore((s) => s.setPlayhead);
  const selectedClipId = useEditorStore((s) => s.selectedClipId);
  const selectClip = useEditorStore((s) => s.selectClip);
  const workspace = useEditorStore((s) => s.workspace);

  const [zoom, setZoom] = useState(1);
  const [viewport, setViewport] = useState<readonly [number, number]>([0, 1]);
  const [tool, setTool] = useState<TimelineTool>("select");
  const [snap, setSnap] = useState(true);
  const [linked, setLinked] = useState(false);

  const total = timeline?.duration ?? 0;
  const tracks: Track[] = timeline?.tracks ?? [];

  const rows = useMemo<RowSpec[]>(() => {
    const captionEmph = workspace === "captions";
    const audioEmph = workspace === "audio";
    const result: RowSpec[] = [];

    let videoIdx = 0;
    for (const t of tracks) {
      const kind = t.kind;
      const isVideo = kind === "video" || kind === "broll" || kind === "image";
      const isAudio = kind === "audio" || kind === "music";
      const isCaption = kind === "captions";
      const isPrimary = kind === "video" && videoIdx === 0;

      let height: number;
      if (captionEmph && isCaption) height = 48;
      else if (captionEmph && !isCaption) height = 26;
      else if (audioEmph && isAudio) height = 56;
      else if (audioEmph && !isAudio) height = 26;
      else if (isVideo) height = 44;
      else if (isCaption) height = 28;
      else height = 36;

      const dim =
        (captionEmph && !isCaption) || (audioEmph && !isAudio);

      let items: ReturnType<typeof buildClipItems> = [];
      let sub: string | undefined;
      let trackId: string;

      if (kind === "video") {
        items = buildClipItems(t.clips);
        trackId = isPrimary ? "V1" : `V${videoIdx + 1}`;
        videoIdx++;
      } else if (kind === "broll") {
        items = buildBrollItems(t.broll);
        trackId = "V2";
        sub = "b-roll";
      } else if (kind === "image") {
        items = buildImageItems(t.image_stills);
        trackId = "V3";
        sub = "images";
      } else if (kind === "captions") {
        items = buildCaptionItems(t.captions);
        trackId = "C1";
        sub = "captions";
      } else if (kind === "audio") {
        items = buildClipItems(t.clips);
        trackId = "A1";
        sub = "dialogue";
      } else {
        items = buildMusicItems(t.music);
        trackId = "A2";
        sub = "music";
      }

      result.push({
        trackId,
        kind,
        primary: isPrimary,
        sub,
        height,
        dim,
        items,
      });
    }
    return result;
  }, [tracks, workspace]);

  const videoClips: Clip[] = useMemo(() => {
    const t = tracks.find((tr) => tr.kind === "video");
    return t?.clips ?? [];
  }, [tracks]);

  const meta = timeline?.metadata;
  const title = project?.name ?? "untitled";
  const showMinimap = workspace !== "color" && workspace !== "deliver";

  if (!timeline || total <= 0) {
    return (
      <div className="flex h-full flex-col">
        <TimelineToolbar
          title={title}
          tool={tool}
          setTool={setTool}
          zoom={zoom}
          setZoom={setZoom}
          snap={snap}
          setSnap={setSnap}
          linked={linked}
          setLinked={setLinked}
        />
        <div className="flex flex-1 items-center justify-center text-[11px] text-fg-muted">
          no timeline yet
        </div>
      </div>
    );
  }

  const phRatio =
    viewport[1] > viewport[0]
      ? (playhead / total - viewport[0]) / (viewport[1] - viewport[0])
      : 0;

  return (
    <div className="flex h-full w-full min-h-0 flex-col">
      <TimelineToolbar
        title={title}
        tool={tool}
        setTool={setTool}
        zoom={zoom}
        setZoom={setZoom}
        snap={snap}
        setSnap={setSnap}
        linked={linked}
        setLinked={setLinked}
      />

      <TimelineRuler
        total={total}
        viewport={viewport}
        playhead={playhead}
        headerWidth={HEADER_W}
        onScrub={setPlayhead}
        retention={meta?.retention}
        heatmap={meta?.heatmap}
        markers={meta?.markers}
      />

      <div className="relative min-h-0 flex-1 overflow-auto bg-timeline">
        {rows.map((row) => (
          <TimelineTrack
            key={`${row.trackId}-${row.kind}`}
            trackId={row.trackId}
            kind={row.kind}
            primary={row.primary}
            sub={row.sub}
            height={row.height}
            dim={row.dim}
            headerWidth={HEADER_W}
            total={total}
            viewport={viewport}
            items={row.items}
            selectedClipId={selectedClipId}
            onSelect={selectClip}
          />
        ))}

        {phRatio >= 0 && phRatio <= 1 && (
          <div
            className="pointer-events-none absolute inset-y-0 z-[4]"
            style={{ left: `${HEADER_W}px`, right: 0 }}
          >
            <div
              className="absolute inset-y-0 w-px bg-accent opacity-65"
              style={{ left: `${phRatio * 100}%` }}
            />
          </div>
        )}
      </div>

      {showMinimap && (
        <TimelineMinimap
          total={total}
          viewport={viewport}
          setViewport={setViewport}
          headerWidth={HEADER_W}
          clips={videoClips}
        />
      )}
    </div>
  );
}
