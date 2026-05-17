import { useCallback, useEffect, useRef, useState } from "react";
import { useDropzone, type FileRejection } from "react-dropzone";
import {
  Upload,
  Video,
  Music,
  CircleAlert,
  Loader2,
  RefreshCw,
  CircleCheck,
  Subtitles,
  Image as ImageIcon,
  Sparkles,
  RotateCcw,
  type LucideIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { apiClient } from "@/lib/api";
import {
  useEditorStore,
  type Asset,
  type AssetKind,
  type PipelineState,
} from "@/stores/editor-store";
import type { Timeline } from "@/types/timeline";
import { preprocessAsset, isStuckAsset } from "@/lib/asset-pipeline";
import { SearchPanel } from "./SearchPanel";

interface AssetsPanelProps {
  search?: string;
}

export function AssetsPanel({ search = "" }: AssetsPanelProps = {}) {
  const assets = useEditorStore((s) => s.assets);
  const activeAssetId = useEditorStore((s) => s.activeAssetId);
  const activeProjectId = useEditorStore((s) => s.activeProjectId);
  const currentTimeline = useEditorStore((s) => s.timeline);
  const addAsset = useEditorStore((s) => s.addAsset);
  const updateAsset = useEditorStore((s) => s.updateAsset);
  const setActiveAsset = useEditorStore((s) => s.setActiveAsset);
  const setTimeline = useEditorStore((s) => s.setTimeline);
  const [appendingId, setAppendingId] = useState<string | null>(null);

  const dedupedAssets = (() => {
    const seen = new Set<string>();
    const out: Asset[] = [];
    for (const a of assets) {
      if (seen.has(a.id)) continue;
      seen.add(a.id);
      out.push(a);
    }
    return out;
  })();

  const visibleAssets = (() => {
    const q = search.trim().toLowerCase();
    if (!q) return dedupedAssets;
    return dedupedAssets.filter((a) => a.filename.toLowerCase().includes(q));
  })();

  const refreshAssets = useCallback(async () => {
    try {
      const existing = activeProjectId
        ? await apiClient.listProjectAssets(activeProjectId)
        : await apiClient.listAssets();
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
      return;
    }
  }, [addAsset, updateAsset, activeProjectId]);

  useEffect(() => {
    void refreshAssets();
  }, [refreshAssets]);

  const kickedRef = useRef<Set<string>>(new Set());
  useEffect(() => {
    for (const asset of assets) {
      if (!isStuckAsset(asset)) continue;
      if (kickedRef.current.has(asset.id)) continue;
      kickedRef.current.add(asset.id);
      void preprocessAsset(asset.id);
    }
  }, [assets]);

  const onDrop = useCallback(
    async (files: File[]) => {
      const projectId = useEditorStore.getState().activeProjectId;
      for (const file of files) {
        const tempId = crypto.randomUUID();
        const guessedKind = guessKindFromFile(file);
        const placeholder: Asset = {
          id: tempId,
          filename: file.name,
          sizeBytes: file.size,
          signedUrl: "",
          geminiFileName: null,
          durationSeconds: null,
          contentType: file.type || fallbackContentType(file.name),
          kind: guessedKind,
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
          const result = await apiClient.uploadAsset(file, { projectId });
          updateAsset(tempId, {
            id: result.asset_id,
            filename: result.filename,
            sizeBytes: result.size_bytes,
            signedUrl: result.signed_url,
            geminiFileName: result.gemini_file_name,
            durationSeconds: result.duration_seconds,
            contentType: result.content_type,
            kind: result.kind,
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
    [addAsset, updateAsset],
  );

  const [dropError, setDropError] = useState<string | null>(null);

  const onDropRejected = useCallback((rejections: FileRejection[]) => {
    const first = rejections[0];
    const reason = first?.errors[0]?.message ?? "file rejected";
    setDropError(`${first?.file.name ?? "file"}: ${reason}`);
  }, []);

  const onDropWithReset = useCallback(
    (files: File[]) => {
      setDropError(null);
      void onDrop(files);
    },
    [onDrop],
  );

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop: onDropWithReset,
    onDropRejected,
    accept: {
      "video/*": [],
      "image/*": [".heic", ".heif", ".HEIC", ".HEIF"],
      "audio/*": [],
    },
    multiple: true,
  });

  function onSelectAsset(asset: Asset) {
    if (asset.status !== "ready") return;
    setActiveAsset(asset.id);
    if (asset.cachedTimeline) {
      setTimeline(asset.cachedTimeline);
    }
  }

  function canAppendForAsset(asset: Asset): boolean {
    if (asset.status !== "ready") return false;
    if (!currentTimeline || !currentTimeline.tracks?.length) return false;
    if (currentTimeline.duration <= 0) return false;
    if (asset.cachedTimeline && asset.cachedTimeline === currentTimeline) return false;
    return true;
  }

  async function onAppendAsset(asset: Asset) {
    if (appendingId) return;
    if (!currentTimeline) return;
    setAppendingId(asset.id);
    try {
      const projectId = useEditorStore.getState().activeProjectId ?? null;
      const response = await apiClient.appendAutoEdit(asset.id, currentTimeline, {
        projectId,
      });
      setTimeline(response.timeline as unknown as Timeline);
    } catch (err) {
      console.error("append failed", err);
    } finally {
      setAppendingId(null);
    }
  }

  function onRetryAsset(asset: Asset) {
    kickedRef.current.delete(asset.id);
    updateAsset(asset.id, {
      status: "processing",
      pipeline: {
        upload: "ok",
        transcript: "running",
        frames: "running",
        timeline: "running",
      },
    });
    void preprocessAsset(asset.id);
  }

  return (
    <div className="flex h-full flex-col">
      <div className="flex h-7 shrink-0 items-center gap-1.5 border-b border-hairline px-2.5">
        <h2 className="text-[10.5px] font-semibold uppercase tracking-[0.04em] text-fg-muted">
          Assets
        </h2>
        <div className="flex-1" />
        <button
          type="button"
          onClick={() => void refreshAssets()}
          className="grid size-[22px] place-items-center rounded-sm text-fg-muted transition-colors hover:bg-panel-3 hover:text-fg-strong"
          aria-label="refresh assets"
          title="refresh asset URLs"
        >
          <RefreshCw className="size-3" />
        </button>
      </div>

      <div className="px-2 pt-2">
        <div
          {...getRootProps()}
          className={cn(
            "flex h-[88px] cursor-pointer flex-col items-center justify-center gap-1 border-[1.5px] border-dashed bg-panel-2 px-3 text-center transition-colors",
            isDragActive
              ? "border-accent text-accent"
              : "border-border-strong text-fg-muted hover:border-accent hover:text-accent",
          )}
        >
          <input {...getInputProps()} />
          <Upload className="size-4" />
          <span className="text-[10.5px]">
            {isDragActive ? "Drop to add" : "Drop video, image, or audio"}
          </span>
          <span className="font-mono text-[9.5px] text-fg-subtle">
            MP4 · MOV · HEIC · JPG · MP3 · WAV
          </span>
        </div>
        {dropError && (
          <div className="mt-1.5 flex items-center gap-1.5 rounded-sm border border-danger/40 bg-[rgba(225,96,96,0.12)] px-2 py-1 text-[10.5px] text-danger">
            <CircleAlert className="size-2.5 shrink-0" />
            <span className="truncate">{dropError}</span>
          </div>
        )}
      </div>

      <div className="nle-scroll min-h-0 flex-1 space-y-1 px-2 pt-2">
        {visibleAssets.length === 0 ? (
          <p className="px-1.5 py-2 text-[10.5px] text-fg-subtle">
            {assets.length === 0 ? "No assets yet." : "No matches."}
          </p>
        ) : (
          visibleAssets.map((asset) => {
            const isActive = asset.id === activeAssetId;
            const ready = asset.status === "ready";
            const processing = asset.status === "processing";
            const failed = asset.status === "failed";
            const uploading = asset.status === "uploading";
            const appendable = canAppendForAsset(asset);
            const isAppending = appendingId === asset.id;
            return (
              <button
                key={asset.id}
                type="button"
                onClick={() => onSelectAsset(asset)}
                disabled={!ready}
                draggable={ready}
                onDragStart={(e) => {
                  if (!ready) {
                    e.preventDefault();
                    return;
                  }
                  e.dataTransfer.setData("text/asset-id", asset.id);
                  e.dataTransfer.effectAllowed = "copy";
                }}
                className={cn(
                  "group flex w-full flex-col gap-1 rounded-sm px-2 py-1.5 text-left transition-colors",
                  isActive
                    ? "bg-accent-soft text-accent"
                    : ready
                      ? "bg-panel-2 hover:bg-panel-3"
                      : "bg-panel-2 opacity-80",
                  !ready && "cursor-default",
                  ready && "cursor-grab active:cursor-grabbing",
                )}
              >
                <div className="flex items-center gap-1.5 text-[11px]">
                  {uploading ? (
                    <Loader2 className="size-3 shrink-0 animate-spin text-accent" />
                  ) : processing ? (
                    <Loader2 className="size-3 shrink-0 animate-spin text-accent" />
                  ) : failed ? (
                    <CircleAlert className="size-3 shrink-0 text-danger" />
                  ) : (
                    <KindIcon kind={asset.kind} />
                  )}
                  <span className="truncate font-mono text-fg-strong">
                    {asset.filename}
                  </span>
                  {appendable && !isAppending && (
                    <span className="ml-auto hidden items-center gap-1 group-hover:inline-flex">
                      <span
                        role="button"
                        tabIndex={0}
                        onClick={(e) => {
                          e.stopPropagation();
                          onSelectAsset(asset);
                        }}
                        onKeyDown={(e) => {
                          if (e.key === "Enter" || e.key === " ") {
                            e.stopPropagation();
                            onSelectAsset(asset);
                          }
                        }}
                        title="Replace current timeline with this asset"
                        className="inline-flex h-[18px] cursor-pointer items-center rounded-sm bg-panel-3 px-1.5 text-[9.5px] text-fg-default hover:bg-panel-2 hover:text-fg-strong"
                      >
                        Replace
                      </span>
                      <span
                        role="button"
                        tabIndex={0}
                        onClick={(e) => {
                          e.stopPropagation();
                          void onAppendAsset(asset);
                        }}
                        onKeyDown={(e) => {
                          if (e.key === "Enter" || e.key === " ") {
                            e.stopPropagation();
                            void onAppendAsset(asset);
                          }
                        }}
                        title="Append this asset to the current timeline"
                        className="inline-flex h-[18px] cursor-pointer items-center rounded-sm bg-accent-soft px-1.5 text-[9.5px] text-accent hover:brightness-110"
                      >
                        Append
                      </span>
                    </span>
                  )}
                  {isAppending && (
                    <span className="ml-auto inline-flex items-center gap-1 text-[9.5px] text-accent">
                      <Loader2 className="size-2.5 animate-spin" />
                      appending
                    </span>
                  )}
                  {ready && !appendable && !isAppending && (
                    <CircleCheck className="ml-auto size-2.5 shrink-0 text-success" />
                  )}
                  {failed && (
                    <span
                      role="button"
                      tabIndex={0}
                      onClick={(e) => {
                        e.stopPropagation();
                        onRetryAsset(asset);
                      }}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          e.stopPropagation();
                          onRetryAsset(asset);
                        }
                      }}
                      title="Retry processing"
                      className="ml-auto inline-flex h-[18px] cursor-pointer items-center gap-1 rounded-sm bg-panel-3 px-1.5 text-[9.5px] text-fg-default hover:bg-panel-2 hover:text-fg-strong"
                    >
                      <RotateCcw className="size-2.5" />
                      retry
                    </span>
                  )}
                </div>

                {asset.kind === "image" && asset.signedUrl && (
                  <img
                    src={asset.signedUrl}
                    alt={asset.filename}
                    loading="lazy"
                    className="ml-4 h-4 w-auto max-w-full rounded-xs object-cover"
                  />
                )}

                {(processing || failed) && (
                  <div className="ml-4 flex flex-wrap gap-1.5 font-mono text-[9px]">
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

interface StepBadgeProps {
  icon: LucideIcon;
  label: string;
  state: PipelineState;
}

function StepBadge({ icon: Icon, label, state }: StepBadgeProps) {
  const color =
    state === "ok"
      ? "text-success"
      : state === "failed"
        ? "text-danger"
        : state === "running"
          ? "text-accent"
          : "text-fg-faint";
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
  kind: AssetKind;
}): Asset {
  return {
    id: raw.asset_id,
    filename: raw.filename,
    sizeBytes: raw.size_bytes,
    signedUrl: raw.signed_url,
    geminiFileName: raw.gemini_file_name,
    durationSeconds: raw.duration_seconds,
    contentType: raw.content_type,
    kind: raw.kind,
    status: "ready",
    pipeline: {
      upload: "ok",
      transcript: "idle",
      frames: "idle",
      timeline: "idle",
    },
  };
}

const IMAGE_EXT_RE = /\.(heic|heif|jpe?g|png|webp|gif|bmp|tiff?|avif)$/i;
const AUDIO_EXT_RE = /\.(mp3|wav|m4a|aac|flac|ogg|opus|wma)$/i;
const VIDEO_EXT_RE = /\.(mp4|mov|m4v|webm|mkv|avi|flv|wmv|mpeg|mpg|3gp)$/i;

function guessKindFromFile(file: File): AssetKind {
  if (file.type.startsWith("image/") || IMAGE_EXT_RE.test(file.name)) return "image";
  if (file.type.startsWith("audio/") || AUDIO_EXT_RE.test(file.name)) return "audio";
  return "video";
}

function fallbackContentType(name: string): string {
  if (IMAGE_EXT_RE.test(name)) return "image/jpeg";
  if (AUDIO_EXT_RE.test(name)) return "audio/mpeg";
  if (VIDEO_EXT_RE.test(name)) return "video/mp4";
  return "application/octet-stream";
}

function KindIcon({ kind }: { kind: AssetKind }) {
  if (kind === "image") {
    return <ImageIcon className="size-3 shrink-0 text-fg-muted" />;
  }
  if (kind === "audio") {
    return <Music className="size-3 shrink-0 text-fg-muted" />;
  }
  return <Video className="size-3 shrink-0 text-fg-muted" />;
}
