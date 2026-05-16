import { useCallback, useEffect, useState } from "react";
import { useDropzone } from "react-dropzone";
import { Upload, Video, CircleAlert, Loader2, RefreshCw, Database } from "lucide-react";
import { cn } from "@/lib/utils";
import { apiClient } from "@/lib/api";
import { useEditorStore, type Asset } from "@/stores/editor-store";
import { SearchPanel } from "./SearchPanel";

export function AssetsPanel() {
  const assets = useEditorStore((s) => s.assets);
  const activeAssetId = useEditorStore((s) => s.activeAssetId);
  const addAsset = useEditorStore((s) => s.addAsset);
  const updateAsset = useEditorStore((s) => s.updateAsset);
  const setActiveAsset = useEditorStore((s) => s.setActiveAsset);
  const [indexing, setIndexing] = useState<Record<string, boolean>>({});
  const [indexed, setIndexed] = useState<Record<string, boolean>>({});

  const refreshAssets = useCallback(async () => {
    try {
      const existing = await apiClient.listAssets();
      const localById = new Map(
        useEditorStore.getState().assets.map((a) => [a.id, a]),
      );
      for (const a of existing) {
        const fresh: Partial<Asset> = {
          filename: a.filename,
          sizeBytes: a.size_bytes,
          signedUrl: a.signed_url,
          geminiFileName: a.gemini_file_name,
          durationSeconds: a.duration_seconds,
          contentType: a.content_type,
          status: "ready",
        };
        if (localById.has(a.asset_id)) {
          updateAsset(a.asset_id, fresh);
        } else {
          addAsset(toAsset(a, "ready"));
        }
      }
    } catch {
      /* ignore */
    }
  }, [addAsset, updateAsset]);

  useEffect(() => {
    void refreshAssets();
  }, [refreshAssets]);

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
            status: "ready",
          });
          setActiveAsset(result.asset_id);
        } catch (err) {
          updateAsset(tempId, { status: "failed" });
          console.error("upload failed", err);
        }
      }
    },
    [addAsset, updateAsset, setActiveAsset],
  );

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: { "video/*": [] },
    multiple: true,
  });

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
          {isDragActive ? "drop to add" : "drop a video or click to upload"}
        </span>
      </div>

      <div className="min-h-0 flex-1 space-y-1 overflow-auto">
        {assets.length === 0 ? (
          <p className="px-2 text-xs text-on-surface-variant/60">no assets yet</p>
        ) : (
          assets.map((asset) => (
            <div
              key={asset.id}
              className={cn(
                "flex items-center gap-1 rounded-sm pl-2 pr-1 py-1 text-xs transition-colors",
                asset.id === activeAssetId
                  ? "bg-primary-container/40 text-on-primary-container"
                  : "bg-surface-container-high",
              )}
            >
              <button
                type="button"
                onClick={() => asset.status === "ready" && setActiveAsset(asset.id)}
                className="flex min-w-0 flex-1 items-center gap-2 text-left"
              >
                {asset.status === "uploading" ? (
                  <Loader2 className="size-3 shrink-0 animate-spin text-on-surface-variant" />
                ) : asset.status === "failed" ? (
                  <CircleAlert className="size-3 shrink-0 text-error" />
                ) : (
                  <Video className="size-3 shrink-0 text-on-surface-variant" />
                )}
                <span className="truncate font-mono">{asset.filename}</span>
              </button>
              <button
                type="button"
                onClick={async () => {
                  if (indexing[asset.id]) return;
                  setIndexing((p) => ({ ...p, [asset.id]: true }));
                  try {
                    await apiClient.indexAsset(asset.id);
                    setIndexed((p) => ({ ...p, [asset.id]: true }));
                  } catch (err) {
                    console.error("index failed", err);
                  } finally {
                    setIndexing((p) => ({ ...p, [asset.id]: false }));
                  }
                }}
                disabled={asset.status !== "ready"}
                title={indexed[asset.id] ? "re-index" : "index frames + transcript for search"}
                className={cn(
                  "rounded-sm p-1 transition-colors hover:bg-surface-variant",
                  indexed[asset.id] && "text-accent-strong",
                  asset.status !== "ready" && "opacity-30",
                )}
              >
                {indexing[asset.id] ? (
                  <Loader2 className="size-3 animate-spin" />
                ) : (
                  <Database className="size-3" />
                )}
              </button>
            </div>
          ))
        )}
      </div>

      <SearchPanel />
    </div>
  );
}

function toAsset(
  raw: {
    asset_id: string;
    filename: string;
    size_bytes: number;
    signed_url: string;
    gemini_file_name: string | null;
    duration_seconds: number | null;
    content_type: string;
  },
  status: Asset["status"],
): Asset {
  return {
    id: raw.asset_id,
    filename: raw.filename,
    sizeBytes: raw.size_bytes,
    signedUrl: raw.signed_url,
    geminiFileName: raw.gemini_file_name,
    durationSeconds: raw.duration_seconds,
    contentType: raw.content_type,
    status,
  };
}
