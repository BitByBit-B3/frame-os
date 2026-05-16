import { useCallback } from "react";
import { useDropzone } from "react-dropzone";
import { Upload, Video } from "lucide-react";
import { cn } from "@/lib/utils";
import { useEditorStore } from "@/stores/editor-store";

/** Left panel — drag-drop upload zone + asset list. */
export function AssetsPanel() {
  const assets = useEditorStore((s) => s.assets);
  const addAsset = useEditorStore((s) => s.addAsset);

  const onDrop = useCallback(
    (files: File[]) => {
      for (const file of files) {
        addAsset({
          id: crypto.randomUUID(),
          filename: file.name,
          status: "uploading",
        });
      }
      // TODO: actually POST to /assets once that endpoint lands
    },
    [addAsset],
  );

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: { "video/*": [] },
    multiple: true,
  });

  return (
    <div className="flex h-full flex-col gap-3 p-3">
      <h2 className="text-xs font-medium uppercase tracking-wide text-on-surface-variant">
        Assets
      </h2>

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
          <p className="px-2 text-xs text-on-surface-variant/60">
            no assets yet
          </p>
        ) : (
          assets.map((asset) => (
            <div
              key={asset.id}
              className="flex items-center gap-2 rounded-sm bg-surface-container-high px-2 py-1.5 text-xs"
            >
              <Video className="size-3 shrink-0 text-on-surface-variant" />
              <span className="truncate font-mono">{asset.filename}</span>
              <span className="ml-auto text-on-surface-variant/60">
                {asset.status}
              </span>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
