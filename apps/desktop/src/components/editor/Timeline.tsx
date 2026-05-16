import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Plus } from "lucide-react";
import { useEditorStore } from "@/stores/editor-store";
import { TimelineRuler } from "./timeline/TimelineRuler";
import { TimelineToolbar } from "./timeline/TimelineToolbar";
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
  const addToSelection = useEditorStore((s) => s.addToSelection);
  const workspace = useEditorStore((s) => s.workspace);
  const tool = useEditorStore((s) => s.timelineTool);
  const setTool = useEditorStore((s) => s.setTimelineTool);
  const snap = useEditorStore((s) => s.timelineSnap);
  const setSnap = useEditorStore((s) => s.setTimelineSnap);
  const linked = useEditorStore((s) => s.timelineLinked);
  const setLinked = useEditorStore((s) => s.setTimelineLinked);
  const splitClipAtPlayhead = useEditorStore((s) => s.splitClipAtPlayhead);
  const rippleDeleteClip = useEditorStore((s) => s.rippleDeleteClip);
  const addMarkerAtPlayhead = useEditorStore((s) => s.addMarkerAtPlayhead);
  const updateClipStart = useEditorStore((s) => s.updateClipStart);
  const addTrack = useEditorStore((s) => s.addTrack);
  const trimClip = useEditorStore((s) => s.trimClip);
  const addClip = useEditorStore((s) => s.addClip);
  const moveCaption = useEditorStore((s) => s.moveCaption);
  const [ctxMenu, setCtxMenu] = useState<
    { x: number; y: number; clipId: string } | null
  >(null);

  const [zoom, setZoom] = useState(1);
  const [viewport, setViewport] = useState<readonly [number, number]>([0, 1]);
  const shiftHeldRef = useRef(false);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      shiftHeldRef.current = e.shiftKey;
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener("keyup", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("keyup", onKey);
    };
  }, []);

  useEffect(() => {
    const span = Math.max(0.05, Math.min(1, 1 / zoom));
    if (span >= 1) {
      setViewport([0, 1]);
      return;
    }
    const total2 = timeline?.duration ?? 0;
    const center = total2 > 0 ? playhead / total2 : 0.5;
    let lo = Math.max(0, center - span / 2);
    let hi = Math.min(1, lo + span);
    if (hi - lo < span) lo = Math.max(0, hi - span);
    setViewport([lo, hi]);
  }, [zoom, timeline?.duration, playhead]);

  useEffect(() => {
    const onZoom = (e: Event) => {
      const ce = e as CustomEvent<{ delta?: number; absolute?: number }>;
      if (ce.detail?.absolute != null) {
        setZoom(Math.max(0.5, Math.min(8, ce.detail.absolute)));
      } else if (ce.detail?.delta != null) {
        setZoom((z) => Math.max(0.5, Math.min(8, z + ce.detail!.delta!)));
      }
    };
    window.addEventListener("frameos:zoom", onZoom);
    return () => window.removeEventListener("frameos:zoom", onZoom);
  }, []);

  const handleClipClick = useCallback(
    (id: string) => {
      if (tool === "razor") {
        splitClipAtPlayhead(id);
        return;
      }
      if (tool === "ripple") {
        rippleDeleteClip(id);
        return;
      }
      if (shiftHeldRef.current) {
        addToSelection(id);
        return;
      }
      selectClip(id);
    },
    [tool, splitClipAtPlayhead, rippleDeleteClip, selectClip, addToSelection],
  );

  const handleDropAsset = useCallback(
    (assetId: string, startSec: number) => {
      const assets = useEditorStore.getState().assets;
      const asset = assets.find((a) => a.id === assetId);
      if (!asset) return;
      const dur = asset.durationSeconds ?? 5;
      addClip({
        id: `c-${Date.now()}`,
        source: assetId,
        in: 0,
        out: dur,
        start: Math.max(0, startSec),
        transform: { crop: "16:9", zoom: 1, track_face: false },
      });
    },
    [addClip],
  );

  const handleClipContextMenu = useCallback(
    (clipId: string, x: number, y: number) => {
      selectClip(clipId);
      setCtxMenu({ clipId, x, y });
    },
    [selectClip],
  );

  useEffect(() => {
    if (!ctxMenu) return;
    const close = () => setCtxMenu(null);
    window.addEventListener("mousedown", close);
    window.addEventListener("scroll", close, true);
    return () => {
      window.removeEventListener("mousedown", close);
      window.removeEventListener("scroll", close, true);
    };
  }, [ctxMenu]);

  const contentDuration = timeline?.duration ?? 0;
  const total = contentDuration > 0 ? Math.max(contentDuration * 1.25, contentDuration + 15) : 0;
  const tracks: Track[] = timeline?.tracks ?? [];

  const rows = useMemo<RowSpec[]>(() => {
    const captionEmph = workspace === "captions";
    const audioEmph = workspace === "audio";
    const result: RowSpec[] = [];

    let videoIdx = 0;
    let brollIdx = 0;
    let imageIdx = 0;
    let captionIdx = 0;
    let audioIdx = 0;
    let musicIdx = 0;

    for (let trackPos = 0; trackPos < tracks.length; trackPos += 1) {
      const t = tracks[trackPos];
      if (!t) continue;
      const kind = t.kind;
      const isVideo = kind === "video" || kind === "broll" || kind === "image";
      const isAudio = kind === "audio" || kind === "music";
      const isCaption = kind === "captions";
      const isPrimary = kind === "video" && videoIdx === 0;

      let height: number;
      if (captionEmph && isCaption) height = 56;
      else if (captionEmph && !isCaption) height = 38;
      else if (audioEmph && isAudio) height = 64;
      else if (audioEmph && !isAudio) height = 38;
      else if (isVideo) height = 52;
      else if (isCaption) height = 40;
      else height = 46;

      const dim =
        (captionEmph && !isCaption) || (audioEmph && !isAudio);

      let items: ReturnType<typeof buildClipItems> = [];
      let sub: string | undefined;
      let trackId: string;

      if (kind === "video") {
        items = buildClipItems(t.clips);
        videoIdx += 1;
        trackId = `V${videoIdx}`;
      } else if (kind === "broll") {
        items = buildBrollItems(t.broll);
        brollIdx += 1;
        trackId = `BR${brollIdx}`;
        sub = "b-roll";
      } else if (kind === "image") {
        items = buildImageItems(t.image_stills);
        imageIdx += 1;
        trackId = `IMG${imageIdx}`;
        sub = "images";
      } else if (kind === "captions") {
        items = buildCaptionItems(t.captions);
        captionIdx += 1;
        trackId = `C${captionIdx}`;
        sub = "captions";
      } else if (kind === "audio") {
        items = buildClipItems(t.clips);
        audioIdx += 1;
        trackId = `A${audioIdx}`;
        sub = audioIdx === 1 ? "dialogue" : `audio ${audioIdx}`;
      } else {
        items = buildMusicItems(t.music);
        musicIdx += 1;
        trackId = `M${musicIdx}`;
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

  const snapTargets = useMemo<number[]>(() => {
    const targets = new Set<number>();
    targets.add(0);
    targets.add(playhead);
    for (const t of tracks) {
      if (t.clips) {
        for (const c of t.clips) {
          targets.add(c.start);
          targets.add(c.start + Math.max(0, c.out - c.in));
        }
      }
      if (t.captions) {
        for (const c of t.captions) {
          targets.add(c.start);
          targets.add(c.end);
        }
      }
      if (t.broll) {
        for (const b of t.broll) {
          targets.add(b.start);
          targets.add(b.start + b.duration);
        }
      }
      if (t.music) {
        for (const m of t.music) {
          targets.add(m.start);
          targets.add(m.start + (m.duration ?? 30));
        }
      }
      if (t.image_stills) {
        for (const s of t.image_stills) {
          targets.add(s.start);
          targets.add(s.start + s.duration);
        }
      }
    }
    return Array.from(targets).sort((a, b) => a - b);
  }, [tracks, playhead]);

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
        onMarker={addMarkerAtPlayhead}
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

      <div
        className="nle-scroll relative min-h-0 flex-1 overflow-y-auto overflow-x-hidden bg-timeline"
        style={{
          cursor:
            tool === "razor"
              ? "crosshair"
              : tool === "ripple"
                ? "not-allowed"
                : "default",
        }}
      >
        <div className="relative">
          {rows.map((row, i) => (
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
              onSelect={handleClipClick}
              onMoveClip={updateClipStart}
              onTrimClip={trimClip}
              onMoveCaption={row.kind === "captions" ? moveCaption : undefined}
              onDropAsset={row.kind === "video" && row.primary ? handleDropAsset : undefined}
              onContextMenuClip={handleClipContextMenu}
              snap={snap}
              snapTargets={snapTargets}
              band={i % 2 === 1}
            />
          ))}

          <AddTrackControl headerWidth={HEADER_W} onAdd={addTrack} />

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

      {ctxMenu && (
        <ClipContextMenu
          x={ctxMenu.x}
          y={ctxMenu.y}
          clipId={ctxMenu.clipId}
          onClose={() => setCtxMenu(null)}
        />
      )}
    </div>
  );
}

interface ClipContextMenuProps {
  x: number;
  y: number;
  clipId: string;
  onClose: () => void;
}

function ClipContextMenu({ x, y, clipId, onClose }: ClipContextMenuProps) {
  const dispatch = (action: string) => {
    window.dispatchEvent(
      new CustomEvent("frameos:clip-action", { detail: { action, clipId } }),
    );
    onClose();
  };
  const items: { label: string; action: string; shortcut?: string }[] = [
    { label: "Cut", action: "cut", shortcut: "Cmd+X" },
    { label: "Copy", action: "copy", shortcut: "Cmd+C" },
    { label: "Paste", action: "paste", shortcut: "Cmd+V" },
    { label: "Duplicate", action: "duplicate", shortcut: "Cmd+D" },
    { label: "Split at playhead", action: "split", shortcut: "Cmd+K" },
    { label: "Close gap before", action: "close-gap-before" },
    { label: "Delete", action: "delete", shortcut: "Del" },
    { label: "Ripple delete", action: "ripple", shortcut: "Shift+Del" },
  ];
  return (
    <div
      className="fixed z-[60] flex w-44 flex-col rounded-sm border border-hairline bg-panel-2 py-1 shadow-lg"
      style={{ left: x, top: y }}
      onMouseDown={(e) => e.stopPropagation()}
      role="menu"
    >
      {items.map((it) => (
        <button
          key={it.action}
          type="button"
          onClick={() => dispatch(it.action)}
          className="flex items-center justify-between px-2.5 py-1 text-left text-[11px] text-fg-default transition-colors hover:bg-panel-3 hover:text-fg-strong"
        >
          <span>{it.label}</span>
          {it.shortcut && (
            <span className="font-mono text-[9.5px] text-fg-subtle">
              {it.shortcut}
            </span>
          )}
        </button>
      ))}
    </div>
  );
}

interface AddTrackControlProps {
  headerWidth: number;
  onAdd: (kind: TrackKind) => void;
}

function AddTrackControl({ headerWidth, onAdd }: AddTrackControlProps) {
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (!wrapRef.current) return;
      if (!wrapRef.current.contains(e.target as Node)) setOpen(false);
    };
    window.addEventListener("mousedown", onDown);
    return () => window.removeEventListener("mousedown", onDown);
  }, [open]);

  const choose = (kind: TrackKind) => {
    onAdd(kind);
    setOpen(false);
  };

  const options: { label: string; kind: TrackKind }[] = [
    { label: "Video", kind: "video" },
    { label: "Caption", kind: "captions" },
    { label: "Audio", kind: "audio" },
    { label: "Music", kind: "music" },
  ];

  return (
    <div ref={wrapRef} className="relative flex h-7 border-b border-hairline-soft">
      <div
        className="flex shrink-0 items-center border-r border-hairline bg-panel"
        style={{ width: headerWidth }}
      >
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          className="flex h-full w-full items-center gap-1 px-2 text-[10px] text-fg-subtle transition-colors hover:bg-panel-2 hover:text-fg-default"
          title="Add track"
        >
          <Plus className="size-3" />
          <span>Add track</span>
        </button>
      </div>
      <div className="flex-1 border-l border-hairline" />
      {open && (
        <div
          className="absolute left-2 z-[6] flex flex-col rounded-md border border-hairline bg-panel-2 py-1 shadow-lg"
          style={{ top: 28, minWidth: 132 }}
        >
          {options.map((o) => (
            <button
              key={o.kind}
              type="button"
              onClick={() => choose(o.kind)}
              className="px-3 py-1.5 text-left text-[11px] text-fg-default transition-colors hover:bg-panel-3 hover:text-fg-strong"
            >
              {o.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
