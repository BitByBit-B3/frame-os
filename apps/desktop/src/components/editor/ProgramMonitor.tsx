import { useEffect, useMemo, useRef } from "react";
import { Pin } from "lucide-react";
import { useEditorStore } from "@/stores/editor-store";
import { fmtTC } from "@/lib/time";
import { colorToCssFilter } from "@/lib/color-grade";
import type { Caption, Clip } from "@/types/timeline";

interface ProgramMonitorProps {
  onPinMoment?: () => void;
}

export function ProgramMonitor({ onPinMoment }: ProgramMonitorProps) {
  const timeline = useEditorStore((s) => s.timeline);
  const playhead = useEditorStore((s) => s.playhead);
  const isPlaying = useEditorStore((s) => s.isPlaying);
  const setPlaying = useEditorStore((s) => s.setPlaying);
  const setPlayhead = useEditorStore((s) => s.setPlayhead);
  const project = useEditorStore((s) => s.project);
  const assets = useEditorStore((s) => s.assets);
  const activeAssetId = useEditorStore((s) => s.activeAssetId);
  const trackHidden = useEditorStore((s) => s.trackHidden);
  const trackMuted = useEditorStore((s) => s.trackMuted);
  const trackSoloed = useEditorStore((s) => s.trackSoloed);

  const videoTrack = timeline?.tracks.find((t) => t.kind === "video");
  const captionTrack = timeline?.tracks.find((t) => t.kind === "captions");
  const videoTrackHidden = trackHidden["V1"] ?? false;
  const captionTrackHidden = trackHidden["C1"] ?? false;
  const anySolo = trackSoloed["A1"] || trackSoloed["A2"];
  const audioMuted = anySolo
    ? !trackSoloed["A1"]
    : Boolean(trackMuted["A1"]);

  const activeClip: Clip | undefined = useMemo(() => {
    if (videoTrackHidden) return undefined;
    const clips = videoTrack?.clips ?? [];
    return clips.find(
      (c) => playhead >= c.start && playhead < c.start + (c.out - c.in),
    );
  }, [videoTrack, playhead, videoTrackHidden]);

  const activeCaptions: Caption[] = useMemo(() => {
    if (!timeline) return [];
    const out: Caption[] = [];
    timeline.tracks.forEach((t, i) => {
      if (t.kind !== "captions") return;
      const id = i === 0 ? "C1" : `C${i + 1}`;
      if (trackHidden[id]) return;
      for (const c of t.captions ?? []) {
        if (playhead >= c.start && playhead < c.end) out.push(c);
      }
    });
    return out;
  }, [timeline, playhead, trackHidden]);
  const activeCaption: Caption | undefined = activeCaptions[0];

  const pgmLabel = activeClip?.source?.split("/").pop() ?? project?.name ?? "program";
  const aspect = timeline?.metadata.target_aspect ?? "16:9";
  const resolution =
    aspect === "9:16" ? "1080x1920" : aspect === "1:1" ? "1080x1080" : "1920x1080";

  const sourceAssetId = activeClip?.source ?? null;
  const sourceAsset = sourceAssetId
    ? assets.find((a) => a.id === sourceAssetId) ?? null
    : null;
  const sourceUrl = sourceAsset?.signedUrl ?? "";

  const totalDuration = timeline?.duration ?? 0;
  const inGap = !activeClip && totalDuration > 0;
  void activeAssetId;

  const sourceTime = useMemo(() => {
    if (!activeClip) return 0;
    return activeClip.in + Math.max(0, playhead - activeClip.start);
  }, [activeClip, playhead]);

  const gradeFilter = useMemo(
    () => colorToCssFilter(activeClip?.color) || "none",
    [activeClip?.color],
  );

  const videoRef = useRef<HTMLVideoElement | null>(null);

  useEffect(() => {
    const v = videoRef.current;
    if (!v) return;
    if (Math.abs(v.currentTime - sourceTime) > 0.25) {
      try {
        v.currentTime = sourceTime;
      } catch {
        // ignore
      }
    }
  }, [sourceTime, sourceUrl]);

  useEffect(() => {
    const v = videoRef.current;
    if (!v) return;
    v.muted = audioMuted;
  }, [audioMuted, sourceUrl]);

  useEffect(() => {
    const v = videoRef.current;
    if (!v) return;
    v.volume = Math.max(0, Math.min(1, activeClip?.volume ?? 1));
  }, [activeClip?.volume, sourceUrl]);

  useEffect(() => {
    const v = videoRef.current;
    if (!v) return;
    v.playbackRate = Math.max(0.25, Math.min(4, activeClip?.speed ?? 1));
  }, [activeClip?.speed, sourceUrl]);

  useEffect(() => {
    const v = videoRef.current;
    if (!v) return;
    if (isPlaying && activeClip) {
      void v.play().catch(() => {});
    } else {
      v.pause();
    }
  }, [isPlaying, sourceUrl, activeClip]);

  useEffect(() => {
    if (!isPlaying || activeClip || !timeline) return;
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = (now - last) / 1000;
      last = now;
      const next = playhead + dt;
      if (next >= totalDuration) {
        setPlayhead(totalDuration);
        setPlaying(false);
        return;
      }
      setPlayhead(next);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [isPlaying, activeClip, timeline, totalDuration, playhead, setPlayhead, setPlaying]);

  return (
    <div className="relative flex min-h-0 min-w-0 items-center justify-center bg-[#0a0a0c]">
      <div
        className="relative m-3 overflow-hidden"
        style={{
          aspectRatio: "16/9",
          width: "min(100%, calc((100% - 40px) * 1))",
          maxHeight: "calc(100% - 30px)",
        }}
      >
        {sourceUrl && activeClip ? (
          <video
            ref={videoRef}
            src={sourceUrl}
            playsInline
            preload="auto"
            className="size-full bg-black object-contain"
            style={{
              filter: gradeFilter,
              opacity:
                (activeClip?.opacity ?? 1) * (activeClip?.transform.opacity ?? 1),
              transform: `translate(${activeClip?.transform.x ?? 0}px, ${activeClip?.transform.y ?? 0}px) scale(${activeClip?.transform.zoom ?? 1}) rotate(${activeClip?.transform.rotation ?? 0}deg)`,
              transformOrigin: "center center",
            }}
            onTimeUpdate={(e) => {
              if (!isPlaying || !activeClip) return;
              const next = activeClip.start + (e.currentTarget.currentTime - activeClip.in);
              setPlayhead(Math.max(0, next));
            }}
            onEnded={() => setPlaying(false)}
            onError={() => setPlaying(false)}
          />
        ) : inGap ? (
          <div className="grid size-full place-items-center bg-black">
            <span
              className="rounded-sm px-1.5 py-0.5 font-mono text-[9px]"
              style={{
                background: "rgba(255,255,255,0.07)",
                color: "rgba(255,255,255,0.55)",
              }}
            >
              GAP
            </span>
          </div>
        ) : (
          <div className="grid size-full place-items-center bg-[#15151b] text-[10px] text-fg-subtle">
            no program
          </div>
        )}

        <div className="pointer-events-none absolute left-2 top-1.5 flex gap-1.5">
          <span className="font-mono text-[9px] tracking-wider text-white/60">
            PGM . {pgmLabel}
          </span>
        </div>
        <div className="pointer-events-none absolute right-2 top-1.5 flex gap-1">
          <span className="bg-black/60 px-1.5 py-px font-mono text-[9px] text-white/70">
            {resolution}
          </span>
        </div>

        {activeCaptions.length > 0 && (
          <div className="pointer-events-none absolute inset-x-0 bottom-[14%] flex flex-col items-center gap-1.5 px-3">
            {activeCaptions.map((c, i) => (
              <CaptionPreview key={`${c.start}-${i}`} text={c.text} style={c.style} />
            ))}
          </div>
        )}

        <div className="pointer-events-none absolute bottom-1.5 right-2">
          <span className="font-mono text-[9px] text-white/65">
            {fmtTC(playhead)}
          </span>
        </div>
        <div className="pointer-events-none absolute bottom-1.5 left-2">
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
            className="absolute bottom-2 left-1/2 inline-flex -translate-x-1/2 items-center gap-1 rounded-sm bg-black/70 px-2 py-1 text-[10px] text-white transition-colors hover:bg-accent"
          >
            <Pin className="size-2.5" />
            Pin moment
          </button>
        )}
      </div>
    </div>
  );
}

function CaptionPreview({ text, style }: { text: string; style: Caption["style"] }) {
  const words = text.split(/\s+/);
  const hi = words.length > 2 ? words[Math.floor(words.length / 2)] : null;
  const before = hi ? words.slice(0, Math.floor(words.length / 2)).join(" ") : text;
  const after = hi ? words.slice(Math.floor(words.length / 2) + 1).join(" ") : "";

  if (style === "bg") {
    return (
      <div
        className="text-center font-sans text-[22px] font-extrabold uppercase tracking-tight text-white"
        style={{
          background: "rgba(0,0,0,0.78)",
          padding: "6px 14px",
          borderRadius: 6,
        }}
      >
        {text}
      </div>
    );
  }

  if (style === "default") {
    return (
      <div
        className="text-center font-sans text-[22px] font-extrabold uppercase tracking-tight text-white"
        style={{
          textShadow: "0 1px 4px rgba(0,0,0,0.85)",
          WebkitTextStroke: "1.5px rgba(0,0,0,0.65)",
        }}
      >
        {text}
      </div>
    );
  }

  if (style === "viral") {
    return (
      <div
        className="text-center font-sans font-black uppercase tracking-tight text-white viral-caption"
        style={{
          fontSize: 28,
          textShadow: "0 2px 8px rgba(0,0,0,0.85)",
          WebkitTextStroke: "2px rgba(0,0,0,0.7)",
          letterSpacing: "-0.01em",
        }}
      >
        <style>{`
          @keyframes viralBounce {
            0%, 100% { transform: scale(1); }
            50% { transform: scale(1.12); }
          }
          .viral-caption .viral-word {
            display: inline-block;
            animation: viralBounce 0.9s ease-in-out infinite;
            color: #22d3ee;
            -webkit-text-stroke: 2px #000;
          }
        `}</style>
        {before}
        {hi && (
          <>
            {" "}
            <span className="viral-word">{hi.toUpperCase()}</span>{" "}
          </>
        )}
        {after}
      </div>
    );
  }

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
