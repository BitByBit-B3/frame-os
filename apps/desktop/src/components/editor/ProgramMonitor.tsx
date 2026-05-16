import { useMemo } from "react";
import { Pin } from "lucide-react";
import { useEditorStore } from "@/stores/editor-store";
import { ClipThumb } from "@/components/atoms/ClipThumb";
import { fmtTC } from "@/lib/time";
import type { Caption, Clip } from "@/types/timeline";

interface ProgramMonitorProps {
  onPinMoment?: () => void;
}

export function ProgramMonitor({ onPinMoment }: ProgramMonitorProps) {
  const timeline = useEditorStore((s) => s.timeline);
  const playhead = useEditorStore((s) => s.playhead);
  const project = useEditorStore((s) => s.project);

  const videoTrack = timeline?.tracks.find((t) => t.kind === "video");
  const captionTrack = timeline?.tracks.find((t) => t.kind === "captions");

  const activeClip: Clip | undefined = useMemo(() => {
    const clips = videoTrack?.clips ?? [];
    return clips.find((c) => playhead >= c.start && playhead < c.start + (c.out - c.in));
  }, [videoTrack, playhead]);

  const activeCaption: Caption | undefined = useMemo(() => {
    const caps = captionTrack?.captions ?? [];
    return caps.find((c) => playhead >= c.start && playhead < c.end);
  }, [captionTrack, playhead]);

  const palette = useMemo(() => {
    const clips = videoTrack?.clips ?? [];
    const idx = clips.findIndex((c) => c === activeClip);
    return Math.max(0, idx);
  }, [videoTrack, activeClip]);

  const pgmLabel = activeClip?.source?.split("/").pop() ?? project?.name ?? "program";
  const aspect = timeline?.metadata.target_aspect ?? "16:9";
  const resolution = aspect === "9:16" ? "1080x1920" : aspect === "1:1" ? "1080x1080" : "1920x1080";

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
          palette={palette}
          count={1}
          style={{ width: "100%", height: "100%" }}
        />

        <div className="absolute left-2 top-1.5 flex gap-1.5">
          <span className="font-mono text-[9px] tracking-wider text-white/60">
            PGM · {pgmLabel}
          </span>
        </div>
        <div className="absolute right-2 top-1.5 flex gap-1">
          <span className="bg-black/60 px-1.5 py-px font-mono text-[9px] text-white/70">
            {resolution}
          </span>
        </div>

        <div className="pointer-events-none absolute left-1/2 top-1/2 size-2 -translate-x-1/2 -translate-y-1/2 border border-white/30" />

        {activeCaption && (
          <div className="absolute inset-x-0 bottom-[14%] flex justify-center px-3">
            <CaptionPreview text={activeCaption.text} />
          </div>
        )}

        <div className="absolute bottom-1.5 right-2">
          <span className="font-mono text-[9px] text-white/65">
            {fmtTC(playhead)}
          </span>
        </div>
        <div className="absolute bottom-1.5 left-2">
          <span className="inline-flex items-center gap-1 font-mono text-[9px] text-white/55">
            <span className="size-1.5 rounded-full bg-[#e64040]" />
            DROPPED 0
          </span>
        </div>

        {onPinMoment && (
          <button
            type="button"
            title="Pin this moment to chat"
            onClick={onPinMoment}
            className="absolute bottom-2 left-1/2 -translate-x-1/2 inline-flex items-center gap-1 rounded-sm border border-white/15 bg-black/70 px-2 py-1 text-[10px] text-white transition-colors hover:bg-accent"
          >
            <Pin className="size-2.5" />
            Pin moment
          </button>
        )}
      </div>
    </div>
  );
}

function CaptionPreview({ text }: { text: string }) {
  const words = text.split(/\s+/);
  const hi = words.length > 2 ? words[Math.floor(words.length / 2)] : null;
  const before = hi ? words.slice(0, Math.floor(words.length / 2)).join(" ") : text;
  const after = hi ? words.slice(Math.floor(words.length / 2) + 1).join(" ") : "";

  return (
    <div
      className="text-center font-sans text-[22px] font-extrabold uppercase tracking-tight text-white"
      style={{
        textShadow: "0 1px 4px rgba(0,0,0,0.8)",
        WebkitTextStroke: "1px rgba(0,0,0,0.5)",
      }}
    >
      {before}
      {hi && (
        <>
          {" "}
          <span
            className="inline-block bg-[#ffd60a] px-1.5 text-black"
            style={{ WebkitTextStroke: "0", transform: "rotate(-1deg)" }}
          >
            {hi.toUpperCase()}
          </span>{" "}
        </>
      )}
      {after}
    </div>
  );
}
