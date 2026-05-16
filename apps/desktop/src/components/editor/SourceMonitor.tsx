import { useEditorStore } from "@/stores/editor-store";
import { ClipThumb } from "@/components/atoms/ClipThumb";

export function SourceMonitor() {
  const assets = useEditorStore((s) => s.assets);
  const activeAssetId = useEditorStore((s) => s.activeAssetId);
  const active = assets.find((a) => a.id === activeAssetId) ?? null;
  const srcLabel = active?.filename ?? "no source";

  return (
    <div className="relative flex min-h-0 min-w-0 items-center justify-center bg-[#0a0a0c]">
      <div
        className="relative m-3"
        style={{
          aspectRatio: "16/9",
          width: "min(100%, calc((100% - 40px) * 1))",
          maxHeight: "calc(100% - 30px)",
        }}
      >
        <ClipThumb
          palette={2}
          count={1}
          style={{ width: "100%", height: "100%" }}
        />
        <div className="absolute left-2 top-1.5 flex items-center gap-1">
          <span className="font-mono text-[9px] tracking-wider text-white/60">
            SRC · {srcLabel}
          </span>
        </div>
        <div className="absolute bottom-1.5 right-2">
          <span className="font-mono text-[9px] text-white/65">
            00:00:12:08
          </span>
        </div>
        <div className="pointer-events-none absolute -bottom-[7px] left-[15%] h-1.5 w-0 border-l-2 border-accent" />
        <div className="pointer-events-none absolute -bottom-[7px] right-[12%] h-1.5 w-0 border-r-2 border-accent" />
      </div>
    </div>
  );
}
