import { useMemo, useState } from "react";
import { Player } from "@remotion/player";
import { AbsoluteFill, OffthreadVideo, Sequence } from "remotion";
import { Film, Sparkles, Loader2 } from "lucide-react";
import { useEditorStore } from "@/stores/editor-store";
import { apiClient } from "@/lib/api";
import type { Clip, Timeline } from "@/types/timeline";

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

  return (
    <AbsoluteFill style={{ backgroundColor: "black" }}>
      {clips.map((clip) => {
        const src = assetUrls[clip.source];
        if (!src) return null;
        const fromFrames = Math.max(0, Math.round(clip.start * FPS));
        const durSec = Math.max(0.1, clip.out - clip.in);
        const durFrames = Math.max(1, Math.round(durSec * FPS));
        return (
          <Sequence
            key={clip.id}
            from={fromFrames}
            durationInFrames={durFrames}
          >
            <OffthreadVideo
              src={src}
              startFrom={Math.round(clip.in * FPS)}
              endAt={Math.round(clip.out * FPS)}
            />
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
  const [building, setBuilding] = useState(false);
  const [buildError, setBuildError] = useState<string | null>(null);

  const assetUrls = useMemo(() => {
    const out: Record<string, string> = {};
    for (const a of assets) {
      if (a.signedUrl) out[a.id] = a.signedUrl;
    }
    return out;
  }, [assets]);

  const activeAsset = assets.find((a) => a.id === activeAssetId);

  async function buildTimeline() {
    if (!activeAssetId || building) return;
    setBuildError(null);
    setBuilding(true);
    try {
      const response = await apiClient.autoEdit(
        activeAssetId,
        "make a punchy short with captions",
      );
      setTimeline(response.timeline as unknown as Timeline);
    } catch (err) {
      setBuildError(err instanceof Error ? err.message : String(err));
    } finally {
      setBuilding(false);
    }
  }

  if (!timeline || timeline.tracks.length === 0) {
    if (activeAsset?.signedUrl) {
      return (
        <div className="flex h-full flex-col items-center justify-center gap-4 p-6">
          <div className="w-full max-w-3xl overflow-hidden rounded-md border border-outline-variant bg-surface-container-high">
            <video
              key={activeAsset.id}
              src={activeAsset.signedUrl}
              controls
              className="w-full"
              style={{ aspectRatio: "16/9", objectFit: "contain", backgroundColor: "black" }}
            />
          </div>
          <button
            type="button"
            onClick={buildTimeline}
            disabled={building}
            className="inline-flex items-center gap-2 rounded-lg bg-primary px-6 py-3 text-base font-semibold text-on-primary shadow-lg shadow-primary/30 transition-colors duration-short4 ease-emphasized hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {building ? (
              <>
                <Loader2 className="size-4 animate-spin" />
                building timeline (large files: 30-60s)...
              </>
            ) : (
              <>
                <Sparkles className="size-4" />
                Build Timeline from this Asset
              </>
            )}
          </button>
          {buildError && (
            <p className="rounded-sm bg-error-container px-3 py-2 text-xs text-on-error-container">
              {buildError}
            </p>
          )}
        </div>
      );
    }
    return (
      <div className="flex h-full items-center justify-center p-6">
        <div className="flex aspect-video w-full max-w-3xl items-center justify-center rounded-md border border-outline-variant bg-surface-container-high">
          <div className="flex flex-col items-center gap-2 text-on-surface-variant">
            <Film className="size-8 opacity-60" />
            <span className="text-sm">drop a video and click it in the asset list</span>
          </div>
        </div>
      </div>
    );
  }

  const aspect = timeline.metadata.target_aspect ?? "16:9";
  const dims = DIMS[aspect] ?? DEFAULT_DIMS;
  const durationFrames = Math.max(1, Math.round(timeline.duration * FPS));

  return (
    <div className="flex h-full items-center justify-center p-6">
      <div
        className="overflow-hidden rounded-md border border-outline-variant bg-surface-container-high"
        style={{
          width: "100%",
          maxWidth: 768,
          aspectRatio: `${dims.width} / ${dims.height}`,
        }}
      >
        <Player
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
