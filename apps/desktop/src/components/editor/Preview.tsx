import { useEffect, useMemo, useRef, useState } from "react";
import { Player, type PlayerRef } from "@remotion/player";
import { AbsoluteFill, Img, OffthreadVideo, Sequence } from "remotion";
import { Film, Loader2 } from "lucide-react";
import { useEditorStore } from "@/stores/editor-store";
import { apiClient } from "@/lib/api";
import { colorToCssFilter } from "@/lib/color-grade";
import type { Clip, ImageStill, Timeline } from "@/types/timeline";

const FPS = 30;
const DEFAULT_DIMS = { width: 1280, height: 720 };
const DIMS: Record<string, { width: number; height: number }> = {
  "16:9": { width: 1280, height: 720 },
  "9:16": { width: 720, height: 1280 },
  "1:1": { width: 1080, height: 1080 },
};

interface CompositionProps {
  timeline: Timeline;
  assetUrls: Record<string, string>;
}

function FrameOSComposition({ timeline, assetUrls }: CompositionProps) {
  const videoTrack = timeline.tracks.find((t) => t.kind === "video");
  const clips: Clip[] = videoTrack?.clips ?? [];
  const imageTrack = timeline.tracks.find((t) => t.kind === "image");
  const stills: ImageStill[] = imageTrack?.image_stills ?? [];

  return (
    <AbsoluteFill style={{ backgroundColor: "black" }}>
      {clips.map((clip) => {
        const src = assetUrls[clip.source];
        if (!src) return null;
        const fromFrames = Math.max(0, Math.round(clip.start * FPS));
        const durSec = Math.max(0.1, clip.out - clip.in);
        const durFrames = Math.max(1, Math.round(durSec * FPS));
        const grade = colorToCssFilter(clip.color);
        return (
          <Sequence
            key={clip.id}
            from={fromFrames}
            durationInFrames={durFrames}
          >
            <AbsoluteFill style={grade ? { filter: grade } : undefined}>
              <OffthreadVideo
                src={src}
                startFrom={Math.round(clip.in * FPS)}
                endAt={Math.round(clip.out * FPS)}
              />
            </AbsoluteFill>
          </Sequence>
        );
      })}
      {stills.map((still) => {
        const src = assetUrls[still.source];
        if (!src) return null;
        const fromFrames = Math.max(0, Math.round(still.start * FPS));
        const durFrames = Math.max(1, Math.round(still.duration * FPS));
        return (
          <Sequence
            key={still.id}
            from={fromFrames}
            durationInFrames={durFrames}
          >
            <AbsoluteFill style={{ backgroundColor: "black" }}>
              <Img
                src={src}
                style={{ width: "100%", height: "100%", objectFit: "contain" }}
              />
            </AbsoluteFill>
          </Sequence>
        );
      })}
    </AbsoluteFill>
  );
}

export function Preview() {
  const timeline = useEditorStore((s) => s.timeline);
  const assets = useEditorStore((s) => s.assets);
  const activeAssetId = useEditorStore((s) => s.activeAssetId);
  const setTimeline = useEditorStore((s) => s.setTimeline);
  const setPlayhead = useEditorStore((s) => s.setPlayhead);
  const setPlaying = useEditorStore((s) => s.setPlaying);
  const [autoBuilding, setAutoBuilding] = useState(false);
  const [buildError, setBuildError] = useState<string | null>(null);
  const [sourceDims, setSourceDims] = useState<{ width: number; height: number } | null>(null);
  const lastBuiltForRef = useRef<string | null>(null);
  const playerRef = useRef<PlayerRef>(null);

  const assetUrls = useMemo(() => {
    const out: Record<string, string> = {};
    for (const a of assets) {
      if (a.signedUrl) out[a.id] = a.signedUrl;
    }
    return out;
  }, [assets]);

  const activeAsset = assets.find((a) => a.id === activeAssetId);

  useEffect(() => {
    setSourceDims(null);
    const url = activeAsset?.signedUrl;
    const kind = activeAsset?.kind;
    if (!url) return;
    if (kind === "audio") return;
    if (kind === "image") {
      const img = new window.Image();
      img.onload = () => {
        if (img.naturalWidth > 0 && img.naturalHeight > 0) {
          setSourceDims({ width: img.naturalWidth, height: img.naturalHeight });
        }
      };
      img.src = url;
      return;
    }
    const v = document.createElement("video");
    v.preload = "metadata";
    v.muted = true;
    v.onloadedmetadata = () => {
      if (v.videoWidth > 0 && v.videoHeight > 0) {
        setSourceDims({ width: v.videoWidth, height: v.videoHeight });
      }
    };
    v.src = url;
  }, [activeAsset?.signedUrl, activeAsset?.kind]);

  useEffect(() => {
    if (!activeAssetId) return;

    const timelineMatchesAsset = timeline?.tracks?.some((t) =>
      (t.clips ?? []).some((c) => c.source === activeAssetId),
    );
    if (timelineMatchesAsset) {
      lastBuiltForRef.current = activeAssetId;
      return;
    }

    if (autoBuilding) return;
    if (lastBuiltForRef.current === activeAssetId) return;

    if (timeline) {
      setTimeline(null);
    }

    lastBuiltForRef.current = activeAssetId;
    setBuildError(null);
    setAutoBuilding(true);
    apiClient
      .autoEdit(activeAssetId, "make a punchy short with captions")
      .then((response) => {
        setTimeline(response.timeline as unknown as Timeline);
      })
      .catch((err: unknown) => {
        setBuildError(err instanceof Error ? err.message : String(err));
        lastBuiltForRef.current = null;
      })
      .finally(() => {
        setAutoBuilding(false);
      });
  }, [activeAssetId, timeline, autoBuilding, setTimeline]);

  useEffect(() => {
    const player = playerRef.current;
    if (!player) return;
    const onFrameUpdate = (e: { detail: { frame: number } }) => {
      setPlayhead(e.detail.frame / FPS);
    };
    const onPlay = () => setPlaying(true);
    const onPause = () => setPlaying(false);
    player.addEventListener("frameupdate", onFrameUpdate);
    player.addEventListener("play", onPlay);
    player.addEventListener("pause", onPause);
    return () => {
      player.removeEventListener("frameupdate", onFrameUpdate);
      player.removeEventListener("play", onPlay);
      player.removeEventListener("pause", onPause);
    };
  }, [timeline, setPlayhead, setPlaying]);

  const previewAspectRatio = sourceDims
    ? `${sourceDims.width} / ${sourceDims.height}`
    : "16 / 9";

  if (!timeline || timeline.tracks.length === 0) {
    if (activeAsset?.signedUrl) {
      return (
        <div className="relative flex h-full items-center justify-center bg-[#0a0a0c] p-3">
          <div
            className="overflow-hidden bg-black"
            style={{
              width: "100%",
              maxWidth: 768,
              maxHeight: "calc(100vh - 12rem)",
              aspectRatio: previewAspectRatio,
            }}
          >
            {activeAsset.kind === "image" ? (
              <img
                key={activeAsset.id}
                src={activeAsset.signedUrl}
                alt={activeAsset.filename}
                className="h-full w-full"
                style={{ objectFit: "contain", backgroundColor: "black" }}
              />
            ) : activeAsset.kind === "audio" ? (
              <div className="flex h-full w-full items-center justify-center bg-black p-6">
                <audio
                  key={activeAsset.id}
                  src={activeAsset.signedUrl}
                  controls
                  onTimeUpdate={(e) =>
                    setPlayhead((e.target as HTMLAudioElement).currentTime)
                  }
                  onPlay={() => setPlaying(true)}
                  onPause={() => setPlaying(false)}
                  className="w-full"
                />
              </div>
            ) : (
              <video
                key={activeAsset.id}
                src={activeAsset.signedUrl}
                controls
                onTimeUpdate={(e) =>
                  setPlayhead((e.target as HTMLVideoElement).currentTime)
                }
                onPlay={() => setPlaying(true)}
                onPause={() => setPlaying(false)}
                className="h-full w-full"
                style={{ objectFit: "contain", backgroundColor: "black" }}
              />
            )}
          </div>
          {autoBuilding && (
            <div className="absolute inset-0 flex items-center justify-center bg-black/60 backdrop-blur-sm">
              <div className="flex items-center gap-2.5 rounded-sm bg-panel-2 px-4 py-2.5 text-[11.5px] text-fg-default shadow-xl">
                <Loader2 className="size-3.5 animate-spin text-accent" />
                Building timeline... (large files take 30-60s)
              </div>
            </div>
          )}
          {buildError && !autoBuilding && (
            <div className="absolute bottom-3 left-1/2 -translate-x-1/2 rounded-sm border border-danger/40 bg-[rgba(225,96,96,0.10)] px-3 py-1.5 text-[10.5px] text-danger">
              auto-edit failed: {buildError}
            </div>
          )}
        </div>
      );
    }
    return (
      <div className="flex h-full items-center justify-center bg-[#0a0a0c] p-3">
        <div className="flex aspect-video w-full max-w-3xl items-center justify-center rounded-sm bg-panel-2">
          <div className="flex flex-col items-center gap-1.5 text-fg-muted">
            <Film className="size-7 opacity-60" />
            <span className="text-[11.5px]">Drop a video and click it in the asset list</span>
          </div>
        </div>
      </div>
    );
  }

  const aspect = timeline.metadata.target_aspect ?? "16:9";
  const fallbackDims = DIMS[aspect] ?? DEFAULT_DIMS;
  const dims = sourceDims ?? fallbackDims;
  const durationFrames = Math.max(1, Math.round(timeline.duration * FPS));

  return (
    <div className="flex h-full items-center justify-center bg-[#0a0a0c] p-3">
      <div
        className="overflow-hidden bg-black"
        style={{
          width: "100%",
          maxWidth: 768,
          maxHeight: "calc(100vh - 12rem)",
          aspectRatio: `${dims.width} / ${dims.height}`,
        }}
      >
        <Player
          ref={playerRef}
          component={FrameOSComposition}
          inputProps={{ timeline, assetUrls }}
          durationInFrames={durationFrames}
          compositionWidth={dims.width}
          compositionHeight={dims.height}
          fps={FPS}
          controls
          style={{ width: "100%", height: "100%" }}
          acknowledgeRemotionLicense
        />
      </div>
    </div>
  );
}
