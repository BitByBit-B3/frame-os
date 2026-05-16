import { useEffect, useRef } from "react";
import { useEditorStore } from "@/stores/editor-store";

export function SourceMonitor() {
  const assets = useEditorStore((s) => s.assets);
  const activeAssetId = useEditorStore((s) => s.activeAssetId);
  const isPlaying = useEditorStore((s) => s.isPlaying);
  const setPlayhead = useEditorStore((s) => s.setPlayhead);
  const setPlaying = useEditorStore((s) => s.setPlaying);
  const playhead = useEditorStore((s) => s.playhead);
  const active = assets.find((a) => a.id === activeAssetId) ?? null;
  const srcLabel = active?.filename ?? "no source";
  const url = active?.signedUrl ?? "";
  const videoRef = useRef<HTMLVideoElement | null>(null);

  useEffect(() => {
    const v = videoRef.current;
    if (!v) return;
    if (isPlaying) {
      void v.play().catch(() => {});
    } else {
      v.pause();
    }
  }, [isPlaying, url]);

  useEffect(() => {
    const v = videoRef.current;
    if (!v) return;
    if (Math.abs(v.currentTime - playhead) > 0.25) {
      try {
        v.currentTime = Math.max(0, playhead);
      } catch {
        // ignore
      }
    }
  }, [playhead]);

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
        {url ? (
          <video
            ref={videoRef}
            src={url}
            muted
            playsInline
            preload="auto"
            className="size-full bg-black object-contain"
            onTimeUpdate={(e) => {
              if (!isPlaying) return;
              setPlayhead(e.currentTarget.currentTime);
            }}
            onEnded={() => setPlaying(false)}
            onError={() => setPlaying(false)}
          />
        ) : (
          <div className="grid size-full place-items-center bg-[#15151b] text-[10px] text-fg-subtle">
            no source
          </div>
        )}
        <div className="pointer-events-none absolute left-2 top-1.5 flex items-center gap-1">
          <span className="font-mono text-[9px] tracking-wider text-white/60">
            SRC . {srcLabel}
          </span>
        </div>
      </div>
    </div>
  );
}
