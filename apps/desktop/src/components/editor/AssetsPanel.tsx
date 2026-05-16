import { useCallback, useEffect } from "react";
import { useDropzone } from "react-dropzone";
import {
  Upload,
  Video,
  CircleAlert,
  Loader2,
  RefreshCw,
  Database,
  CircleCheck,
  Subtitles,
  Image as ImageIcon,
  Sparkles,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { apiClient } from "@/lib/api";
import {
  useEditorStore,
  type Asset,
  type PipelineState,
} from "@/stores/editor-store";
import { SearchPanel } from "./SearchPanel";
import type { Timeline } from "@/types/timeline";

export function AssetsPanel() {
  const assets = useEditorStore((s) => s.assets);
  const activeAssetId = useEditorStore((s) => s.activeAssetId);
  const addAsset = useEditorStore((s) => s.addAsset);
  const updateAsset = useEditorStore((s) => s.updateAsset);
  const setActiveAsset = useEditorStore((s) => s.setActiveAsset);
  const setTimeline = useEditorStore((s) => s.setTimeline);

  const refreshAssets = useCallback(async () => {
    try {
      const existing = await apiClient.listAssets();
      const localById = new Map(
        useEditorStore.getState().assets.map((a) => [a.id, a]),
      );
      for (const a of existing) {
        const local = localById.get(a.asset_id);
        if (local) {
          updateAsset(a.asset_id, {
            filename: a.filename,
            sizeBytes: a.size_bytes,
            signedUrl: a.signed_url,
            geminiFileName: a.gemini_file_name,
            durationSeconds: a.duration_seconds,
            contentType: a.content_type,
          });
        } else {
          addAsset(toAsset(a));
        }
      }
    } catch {
      /* ignore */
    }
  }, [addAsset, updateAsset]);

  useEffect(() => {
    void refreshAssets();
  }, [refreshAssets]);

  const preprocessAsset = useCallback(
    async (assetId: string) => {
      updateAsset(assetId, {
        status: "processing",
        pipeline: {
          upload: "ok",
          transcript: "running",
          frames: "running",
          timeline: "running",
        },
      });

      const stepDone = (step: "transcript" | "frames" | "timeline", state: PipelineState) => {
        const current = useEditorStore.getState().assets.find((a) => a.id === assetId);
        if (!current) return;
        updateAsset(assetId, {
          pipeline: { ...current.pipeline, [step]: state },
        });
      };

      const transcriptJob = apiClient
        .indexAsset(assetId, { includeFrames: false })
        .then(() => stepDone("transcript", "ok"))
        .catch(() => stepDone("transcript", "failed"));

      const framesJob = apiClient
        .indexAsset(assetId, { includeFrames: true, frameIntervalSeconds: 10 })
        .then(() => stepDone("frames", "ok"))
        .catch(() => stepDone("frames", "failed"));

      const timelineJob = apiClient
        .autoEdit(assetId, "make a punchy short with captions")
        .then((response) => {
          const t = response.timeline as unknown as Timeline;
          updateAsset(assetId, { cachedTimeline: t });
          if (useEditorStore.getState().activeAssetId === assetId) {
            setTimeline(t);
          }
          stepDone("timeline", "ok");
        })
        .catch(() => stepDone("timeline", "failed"));

      await Promise.allSettled([transcriptJob, framesJob, timelineJob]);

      const final = useEditorStore.getState().assets.find((a) => a.id === assetId);
      if (!final) return;
      const allOk =
        final.pipeline.timeline === "ok" &&
        (final.pipeline.transcript === "ok" || final.pipeline.transcript === "failed") &&
        (final.pipeline.frames === "ok" || final.pipeline.frames === "failed");
      updateAsset(assetId, {
        status: final.pipeline.timeline === "ok" ? "ready" : "failed",
      });
      if (allOk && useEditorStore.getState().activeAssetId == null) {
        setActiveAsset(assetId);
      }
    },
    [updateAsset, setActiveAsset, setTimeline],
  );

  const onDrop = useCallback(
    async (files: File[]) => {
      for (const file of files) {
        const tempId = crypto.randomUUID();
        const placeholder: Asset = {
          id: tempId,
          filename: file.name,
          sizeBytes: file.size,
          signedUrl: "",
          geminiFileName: null,
          durationSeconds: null,
          contentType: file.type || "video/mp4",
          status: "uploading",
          pipeline: {
            upload: "running",
            transcript: "idle",
            frames: "idle",
            timeline: "idle",
          },
        };
        addAsset(placeholder);
        try {
          const result = await apiClient.uploadAsset(file);
          updateAsset(tempId, {
            id: result.asset_id,
            filename: result.filename,
            sizeBytes: result.size_bytes,
            signedUrl: result.signed_url,
            geminiFileName: result.gemini_file_name,
            durationSeconds: result.duration_seconds,
            contentType: result.content_type,
            status: "processing",
            pipeline: {
              upload: "ok",
              transcript: "idle",
              frames: "idle",
              timeline: "idle",
            },
          });
          void preprocessAsset(result.asset_id);
        } catch (err) {
          updateAsset(tempId, {
            status: "failed",
            pipeline: {
              upload: "failed",
              transcript: "idle",
              frames: "idle",
              timeline: "idle",
            },
          });
          console.error("upload failed", err);
        }
      }
    },
    [addAsset, updateAsset, preprocessAsset],
  );

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: { "video/*": [] },
    multiple: true,
  });

  function onSelectAsset(asset: Asset) {
    if (asset.status !== "ready") return;
    setActiveAsset(asset.id);
    if (asset.cachedTimeline) {
      setTimeline(asset.cachedTimeline);
    }
  }

  return (
    <div className="flex h-full flex-col gap-3 p-3">
      <div className="flex items-center justify-between">
        <h2 className="text-xs font-medium uppercase tracking-wide text-on-surface-variant">
          Assets
        </h2>
        <button
          type="button"
          onClick={() => void refreshAssets()}
          className="rounded-sm p-1 text-on-surface-variant transition-colors hover:bg-surface-variant"
          aria-label="refresh assets"
          title="refresh asset URLs"
        >
          <RefreshCw className="size-3" />
        </button>
      </div>

      <div
        {...getRootProps()}
        className={cn(
          "flex h-32 cursor-pointer flex-col items-center justify-center gap-2 rounded-md border-2 border-dashed bg-surface-container-high px-3 text-center text-sm transition-colors duration-short4 ease-emphasized",
          isDragActive
            ? "border-primary text-primary"
            : "border-outline-variant text-on-surface-variant hover:border-primary hover:text-primary",
        )}
      >
        <input {...getInputProps()} />
        <Upload className="size-5" />
        <span className="text-xs">
          {isDragActive
            ? "drop to add"
            : "drop a video — transcribe + index + build timeline, all on upload"}
        </span>
      </div>

      <div className="min-h-0 flex-1 space-y-2 overflow-auto">
        {assets.length === 0 ? (
          <p className="px-2 text-xs text-on-surface-variant/60">no assets yet</p>
        ) : (
          assets.map((asset) => {
            const isActive = asset.id === activeAssetId;
            const ready = asset.status === "ready";
            const processing = asset.status === "processing";
            const failed = asset.status === "failed";
            return (
              <button
                key={asset.id}
                type="button"
                onClick={() => onSelectAsset(asset)}
                disabled={!ready}
                className={cn(
                  "flex w-full flex-col gap-1.5 rounded-md px-2.5 py-2 text-left text-xs transition-colors",
                  isActive
                    ? "bg-primary-container/40 text-on-primary-container ring-1 ring-primary/40"
                    : ready
                    ? "bg-surface-container-high hover:bg-surface-variant"
                    : "bg-surface-container-high opacity-80",
                  !ready && "cursor-default",
                )}
              >
                <div className="flex items-center gap-2">
                  {asset.status === "uploading" ? (
                    <Loader2 className="size-3 shrink-0 animate-spin text-primary" />
                  ) : processing ? (
                    <Loader2 className="size-3 shrink-0 animate-spin text-primary" />
                  ) : failed ? (
                    <CircleAlert className="size-3 shrink-0 text-error" />
                  ) : (
                    <Video className="size-3 shrink-0 text-on-surface-variant" />
                  )}
                  <span className="truncate font-mono">{asset.filename}</span>
                  {ready && (
                    <CircleCheck className="ml-auto size-3 shrink-0 text-accent-strong" />
                  )}
                </div>

                {(processing || failed) && (
                  <div className="ml-5 flex flex-wrap gap-2 font-mono text-[9px]">
                    <StepBadge
                      icon={Subtitles}
                      label="transcript"
                      state={asset.pipeline.transcript}
                    />
                    <StepBadge
                      icon={ImageIcon}
                      label="frames"
                      state={asset.pipeline.frames}
                    />
                    <StepBadge
                      icon={Sparkles}
                      label="timeline"
                      state={asset.pipeline.timeline}
                    />
                  </div>
                )}
              </button>
            );
          })
        )}
      </div>

      <SearchPanel />
    </div>
  );
}

function StepBadge({
  icon: Icon,
  label,
  state,
}: {
  icon: typeof Database;
  label: string;
  state: PipelineState;
}) {
  const color =
    state === "ok"
      ? "text-accent-strong"
      : state === "failed"
      ? "text-error"
      : state === "running"
      ? "text-primary"
      : "text-on-surface-variant/40";
  const StatusIcon = state === "running" ? Loader2 : Icon;
  return (
    <span className={cn("inline-flex items-center gap-1 lowercase", color)}>
      <StatusIcon
        className={cn("size-2.5", state === "running" && "animate-spin")}
      />
      {label}
    </span>
  );
}

function toAsset(raw: {
  asset_id: string;
  filename: string;
  size_bytes: number;
  signed_url: string;
  gemini_file_name: string | null;
  duration_seconds: number | null;
  content_type: string;
}): Asset {
  return {
    id: raw.asset_id,
    filename: raw.filename,
    sizeBytes: raw.size_bytes,
    signedUrl: raw.signed_url,
    geminiFileName: raw.gemini_file_name,
    durationSeconds: raw.duration_seconds,
    contentType: raw.content_type,
    status: "ready",
    pipeline: {
      upload: "ok",
      transcript: "idle",
      frames: "idle",
      timeline: "idle",
    },
  };
}
