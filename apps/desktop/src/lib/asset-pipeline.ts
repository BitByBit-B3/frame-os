import { apiClient } from "@/lib/api";
import { useEditorStore } from "@/stores/editor-store";
import type { PipelineState } from "@/stores/editor-store";
import type { Timeline } from "@/types/timeline";

export async function preprocessAsset(assetId: string): Promise<void> {
  const store = useEditorStore.getState();
  const current = store.assets.find((a) => a.id === assetId);
  if (!current) return;
  const { updateAsset, setActiveAsset, setTimeline } = store;
  const kind = current.kind;

  const stepDone = (
    step: "transcript" | "frames" | "timeline",
    state: PipelineState,
  ) => {
    const latest = useEditorStore.getState().assets.find((a) => a.id === assetId);
    if (!latest) return;
    updateAsset(assetId, {
      pipeline: { ...latest.pipeline, [step]: state },
    });
  };

  const runTimelineJob = (goal: string) =>
    apiClient
      .autoEdit(assetId, goal)
      .then((response) => {
        const t = response.timeline as unknown as Timeline;
        updateAsset(assetId, { cachedTimeline: t });
        if (useEditorStore.getState().activeAssetId === assetId) {
          setTimeline(t);
        }
        stepDone("timeline", "ok");
      })
      .catch(() => stepDone("timeline", "failed"));

  if (kind === "image") {
    updateAsset(assetId, {
      status: "processing",
      pipeline: {
        upload: "ok",
        transcript: "ok",
        frames: "running",
        timeline: "running",
      },
    });
    const captionJob = apiClient
      .indexAsset(assetId, { includeFrames: false })
      .then(() => stepDone("frames", "ok"))
      .catch(() => stepDone("frames", "failed"));
    const timelineJob = runTimelineJob("use as still");
    await Promise.allSettled([captionJob, timelineJob]);
  } else if (kind === "audio") {
    updateAsset(assetId, {
      status: "processing",
      pipeline: {
        upload: "ok",
        transcript: "running",
        frames: "ok",
        timeline: "running",
      },
    });
    const transcriptJob = apiClient
      .indexAsset(assetId, { includeFrames: false })
      .then(() => stepDone("transcript", "ok"))
      .catch(() => stepDone("transcript", "failed"));
    const timelineJob = runTimelineJob("audio");
    await Promise.allSettled([transcriptJob, timelineJob]);
  } else {
    updateAsset(assetId, {
      status: "processing",
      pipeline: {
        upload: "ok",
        transcript: "running",
        frames: "running",
        timeline: "running",
      },
    });
    const transcriptJob = apiClient
      .indexAsset(assetId, { includeFrames: false })
      .then(() => stepDone("transcript", "ok"))
      .catch(() => stepDone("transcript", "failed"));
    const framesJob = apiClient
      .indexAsset(assetId, { includeFrames: true, frameIntervalSeconds: 10 })
      .then(() => stepDone("frames", "ok"))
      .catch(() => stepDone("frames", "failed"));
    const timelineJob = runTimelineJob("make a punchy short with captions");
    await Promise.allSettled([transcriptJob, framesJob, timelineJob]);
  }

  const final = useEditorStore.getState().assets.find((a) => a.id === assetId);
  if (!final) return;
  updateAsset(assetId, {
    status: final.pipeline.timeline === "ok" ? "ready" : "failed",
  });
  if (
    final.pipeline.timeline === "ok" &&
    useEditorStore.getState().activeAssetId == null
  ) {
    setActiveAsset(assetId);
  }
}

export function isStuckAsset(asset: {
  status: string;
  pipeline: {
    upload: PipelineState;
    transcript: PipelineState;
    frames: PipelineState;
    timeline: PipelineState;
  };
}): boolean {
  return (
    asset.status === "processing" &&
    asset.pipeline.upload === "ok" &&
    asset.pipeline.transcript === "idle" &&
    asset.pipeline.frames === "idle" &&
    asset.pipeline.timeline === "idle"
  );
}
