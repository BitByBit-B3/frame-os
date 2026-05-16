import { useEffect, useMemo, useRef, useState } from "react";
import {
  Music,
  Plus,
  Sparkles,
  Loader2,
  Play,
  Pause,
  Layers,
  Activity,
  AudioLines,
} from "lucide-react";
import { AudioMeter } from "@/components/atoms/AudioMeter";
import { Slider } from "@/components/atoms/Slider";
import { Switch } from "@/components/atoms/Switch";
import { Waveform } from "@/components/atoms/Waveform";
import { apiClient } from "@/lib/api";
import {
  useEditorStore,
  type Asset,
  type GeneratedSource,
} from "@/stores/editor-store";

interface MusicTrackDisplay {
  id: string;
  name: string;
  meta: string;
  duration?: string;
  generated: boolean;
}

type ChannelKind = "speech" | "music" | "sfx" | "master";

interface MixerChannelData {
  id: string;
  name: string;
  kind: ChannelKind;
  vol: number;
  pan: number;
  ducked?: boolean;
  master?: boolean;
}

function formatDuration(seconds: number | null): string | undefined {
  if (seconds == null || seconds <= 0) return undefined;
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m}:${s.toString().padStart(2, "0")}`;
}

function isGenerated(asset: Asset): GeneratedSource | null {
  if (asset.generatedBy) return asset.generatedBy;
  if (asset.id.startsWith("gen-mus-") || asset.id.startsWith("lyria-")) return "lyria";
  if (asset.id.startsWith("gen-") && asset.kind === "audio") return "lyria";
  return null;
}

function toMusicTrack(asset: Asset): MusicTrackDisplay {
  const duration = formatDuration(asset.durationSeconds);
  return {
    id: asset.id,
    name: asset.filename.replace(/\.[^.]+$/, ""),
    meta: duration ?? "audio",
    duration,
    generated: isGenerated(asset) === "lyria",
  };
}

function buildChannelsFromTimeline(
  timeline: ReturnType<typeof useEditorStore.getState>["timeline"],
): MixerChannelData[] {
  if (!timeline) return [];
  const channels: MixerChannelData[] = [];
  let audioIdx = 0;
  for (const track of timeline.tracks) {
    if (track.kind === "audio" && track.clips && track.clips.length > 0) {
      audioIdx += 1;
      channels.push({
        id: `audio-${audioIdx}`,
        name: `A${audioIdx} - Dialogue`,
        kind: "speech",
        vol: 0,
        pan: 0,
      });
    }
    if (track.kind === "music" && track.music && track.music.length > 0) {
      channels.push({
        id: "music",
        name: "Music",
        kind: "music",
        vol: -8,
        pan: 0,
        ducked: true,
      });
    }
  }
  if (channels.length > 0) {
    channels.push({
      id: "master",
      name: "Master",
      kind: "master",
      vol: 0,
      pan: 0,
      master: true,
    });
  }
  return channels;
}

export function AudioMode() {
  const [generating, setGenerating] = useState(false);
  const [genError, setGenError] = useState<string | null>(null);
  const [genPrompt, setGenPrompt] = useState(
    "upbeat cinematic background music",
  );
  const [auditioningId, setAuditioningId] = useState<string | null>(null);
  const project = useEditorStore((s) => s.project);
  const assets = useEditorStore((s) => s.assets);
  const timeline = useEditorStore((s) => s.timeline);
  const playhead = useEditorStore((s) => s.playhead);
  const isPlaying = useEditorStore((s) => s.isPlaying);
  const setPlaying = useEditorStore((s) => s.setPlaying);
  const setPlayhead = useEditorStore((s) => s.setPlayhead);
  const addAsset = useEditorStore((s) => s.addAsset);

  const audioAssets = useMemo(
    () => assets.filter((a) => a.kind === "audio").map(toMusicTrack),
    [assets],
  );
  const generated = audioAssets.filter((a) => a.generated);
  const library = audioAssets.filter((a) => !a.generated);

  const channels = useMemo(() => buildChannelsFromTimeline(timeline), [timeline]);

  const activeClip = useMemo(() => {
    if (!timeline) return null;
    for (const track of timeline.tracks) {
      if (track.kind !== "video") continue;
      const found = track.clips?.find(
        (c) => playhead >= c.start && playhead < c.start + (c.out - c.in),
      );
      if (found) return found;
    }
    for (const track of timeline.tracks) {
      if (track.kind !== "video") continue;
      const first = track.clips?.[0];
      if (first) return first;
    }
    return null;
  }, [timeline, playhead]);

  const programAsset = useMemo(() => {
    if (!activeClip) return null;
    return assets.find((a) => a.id === activeClip.source) ?? null;
  }, [activeClip, assets]);

  const programUrl = programAsset
    ? `${apiClient.baseUrl}/assets/${encodeURIComponent(programAsset.id)}/stream`
    : "";
  const programSeek = useMemo(() => {
    if (!activeClip) return playhead;
    if (
      playhead >= activeClip.start &&
      playhead < activeClip.start + (activeClip.out - activeClip.in)
    ) {
      return activeClip.in + (playhead - activeClip.start);
    }
    return activeClip.in;
  }, [activeClip, playhead]);

  const programRef = useRef<HTMLVideoElement | null>(null);
  const auditionRef = useRef<HTMLAudioElement | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const programSrcRef = useRef<MediaElementAudioSourceNode | null>(null);
  const auditionSrcRef = useRef<MediaElementAudioSourceNode | null>(null);
  const [meterLevel, setMeterLevel] = useState(0);
  const [meterPeak, setMeterPeak] = useState(0);

  const ensureAudioGraph = () => {
    if (typeof window === "undefined") return;
    const AudioCtor = window.AudioContext ?? (window as unknown as {
      webkitAudioContext?: typeof AudioContext;
    }).webkitAudioContext;
    if (!AudioCtor) return;
    if (!audioCtxRef.current) {
      audioCtxRef.current = new AudioCtor();
    }
    const ctx = audioCtxRef.current;
    if (!ctx) return;
    if (!analyserRef.current) {
      const a = ctx.createAnalyser();
      a.fftSize = 512;
      a.smoothingTimeConstant = 0.6;
      a.connect(ctx.destination);
      analyserRef.current = a;
    }
    const v = programRef.current;
    if (v && !programSrcRef.current && analyserRef.current) {
      try {
        const src = ctx.createMediaElementSource(v);
        src.connect(analyserRef.current);
        programSrcRef.current = src;
      } catch {
        void 0;
      }
    }
    const a = auditionRef.current;
    if (a && !auditionSrcRef.current && analyserRef.current) {
      try {
        const src = ctx.createMediaElementSource(a);
        src.connect(analyserRef.current);
        auditionSrcRef.current = src;
      } catch {
        void 0;
      }
    }
    if (ctx.state === "suspended") {
      ctx.resume().catch(() => void 0);
    }
  };

  useEffect(() => {
    const v = programRef.current;
    if (!v) return;
    if (Math.abs(v.currentTime - programSeek) > 0.2) {
      try {
        v.currentTime = programSeek;
      } catch {
        void 0;
      }
    }
  }, [programSeek, programUrl]);

  useEffect(() => {
    const v = programRef.current;
    if (!v) return;
    if (isPlaying) {
      ensureAudioGraph();
      const p = v.play();
      if (p && typeof p.catch === "function") p.catch(() => void 0);
    } else {
      v.pause();
    }
  }, [isPlaying, programUrl]);

  useEffect(() => {
    const anyPlaying = isPlaying || auditioningId != null;
    if (!anyPlaying) {
      setMeterLevel(0);
      setMeterPeak((p) => p * 0.5);
      return;
    }
    ensureAudioGraph();
    const analyser = analyserRef.current;
    if (!analyser) return;
    const buf = new Uint8Array(analyser.fftSize);
    let peakAcc = 0;
    let raf = 0;
    const tick = () => {
      analyser.getByteTimeDomainData(buf);
      let sumSq = 0;
      for (let i = 0; i < buf.length; i += 1) {
        const sample = ((buf[i] ?? 128) - 128) / 128;
        sumSq += sample * sample;
      }
      const rms = Math.sqrt(sumSq / buf.length);
      const level = Math.min(1, rms * 2.6);
      peakAcc = Math.max(level, peakAcc * 0.96);
      setMeterLevel(level);
      setMeterPeak(peakAcc);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [isPlaying, auditioningId]);

  useEffect(() => {
    if (!auditioningId) {
      auditionRef.current?.pause();
      return;
    }
    setPlaying(false);
    const a = auditionRef.current;
    const asset = assets.find((x) => x.id === auditioningId);
    if (!a || !asset) return;
    const streamUrl = `${apiClient.baseUrl}/assets/${encodeURIComponent(asset.id)}/stream`;
    if (a.src !== streamUrl) {
      a.src = streamUrl;
    }
    a.currentTime = 0;
    ensureAudioGraph();
    const p = a.play();
    if (p && typeof p.catch === "function") p.catch(() => void 0);
  }, [auditioningId, assets, setPlaying]);

  const toggleAudition = (assetId: string) => {
    setAuditioningId((prev) => (prev === assetId ? null : assetId));
  };

  async function onGenerateMusic() {
    setGenError(null);
    setGenerating(true);
    try {
      const result = await apiClient.generateMusic({
        prompt: genPrompt,
        duration_seconds: 60,
        project_id: project?.id,
      });
      const newAsset: Asset = {
        id: result.asset_id,
        filename: result.filename ?? `${result.asset_id}.mp3`,
        sizeBytes: 0,
        signedUrl: result.signed_url,
        geminiFileName: null,
        durationSeconds: result.duration_seconds ?? null,
        contentType: result.content_type ?? "audio/mpeg",
        kind: "audio",
        status: "ready",
        pipeline: {
          upload: "ok",
          transcript: "idle",
          frames: "idle",
          timeline: "idle",
        },
        origin: "generated",
        generatedBy: "lyria",
      };
      addAsset(newAsset);
    } catch (err) {
      setGenError(err instanceof Error ? err.message : String(err));
    } finally {
      setGenerating(false);
    }
  }

  return (
    <div className="relative grid h-full min-h-0 grid-cols-[240px_1fr_240px] gap-px bg-hairline">
      <video
        ref={programRef}
        src={programUrl}
        crossOrigin="anonymous"
        playsInline
        preload="auto"
        style={{ position: "absolute", width: 1, height: 1, opacity: 0, pointerEvents: "none" }}
        onLoadedMetadata={() => ensureAudioGraph()}
        onTimeUpdate={(e) => {
          if (!isPlaying || !activeClip) return;
          const next = activeClip.start + (e.currentTarget.currentTime - activeClip.in);
          setPlayhead(Math.max(0, next));
        }}
        onEnded={() => setPlaying(false)}
        onError={() => setPlaying(false)}
      />
      <audio
        ref={auditionRef}
        crossOrigin="anonymous"
        preload="auto"
        onLoadedMetadata={() => ensureAudioGraph()}
        onEnded={() => setAuditioningId(null)}
        onError={() => setAuditioningId(null)}
        style={{ display: "none" }}
      />
      <div className="flex min-h-0 flex-col bg-panel">
        <div className="flex h-7 shrink-0 items-center gap-1.5 border-b border-hairline px-2.5">
          <Music className="size-3 text-fg-muted" />
          <span className="text-[11px] font-medium">Music</span>
          <div className="flex-1" />
          <button
            type="button"
            className="grid size-5 place-items-center rounded-sm text-fg-muted hover:bg-panel-3 hover:text-fg-default"
          >
            <Plus className="size-3" />
          </button>
        </div>
        <div className="border-b border-hairline p-2">
          <input
            value={genPrompt}
            onChange={(e) => setGenPrompt(e.target.value)}
            placeholder="prompt for Lyria"
            className="mb-1.5 h-6 w-full rounded-sm border border-hairline bg-input px-2 text-[10.5px] outline-none placeholder:text-fg-faint"
          />
          <button
            type="button"
            onClick={onGenerateMusic}
            disabled={generating || !genPrompt.trim()}
            className="inline-flex h-6 w-full items-center justify-center gap-1 rounded-sm bg-accent px-2 text-[11px] font-medium text-white hover:bg-accent-hover disabled:opacity-60"
          >
            {generating ? (
              <Loader2 className="size-3 animate-spin" />
            ) : (
              <Sparkles className="size-3" />
            )}
            Generate with Lyria
          </button>
          {genError && (
            <div className="mt-1 font-mono text-[9px] text-danger">{genError}</div>
          )}
        </div>
        <div className="nle-scroll min-h-0 flex-1 p-2">
          {audioAssets.length === 0 ? (
            <EmptyAudio />
          ) : (
            <>
              {generated.length > 0 && (
                <>
                  <SectionHead>Generated - {generated.length}</SectionHead>
                  <div className="mt-1 flex flex-col gap-1">
                    {generated.map((t) => (
                      <MusicRow
                        key={t.id}
                        track={t}
                        playing={auditioningId === t.id}
                        onToggle={() => toggleAudition(t.id)}
                      />
                    ))}
                  </div>
                </>
              )}
              {library.length > 0 && (
                <>
                  <SectionHead className={generated.length > 0 ? "mt-2.5" : ""}>
                    Library - {library.length}
                  </SectionHead>
                  <div className="mt-1 flex flex-col gap-1">
                    {library.map((t) => (
                      <MusicRow
                        key={t.id}
                        track={t}
                        playing={auditioningId === t.id}
                        onToggle={() => toggleAudition(t.id)}
                      />
                    ))}
                  </div>
                </>
              )}
            </>
          )}
        </div>
      </div>

      <div className="flex min-h-0 flex-col bg-panel">
        <div className="flex h-7 shrink-0 items-center gap-1 border-b border-hairline px-2">
          <PanelTab icon={<Music className="size-3" />} active>Audio Mixer</PanelTab>
          <PanelTab icon={<Activity className="size-3" />}>Loudness</PanelTab>
          <PanelTab icon={<Layers className="size-3" />}>Routing</PanelTab>
          <div className="flex-1" />
          {channels.length > 0 && (
            <span className="font-mono text-[10px] text-fg-muted">{channels.length} channels</span>
          )}
        </div>
        {channels.length === 0 ? (
          <div className="grid min-h-0 flex-1 place-items-center p-3">
            <div className="text-center">
              <AudioLines className="mx-auto size-7 text-fg-faint" />
              <div className="mt-2 text-[11px] text-fg-muted">No audio tracks in timeline</div>
              <div className="mt-1 text-[10px] text-fg-subtle">
                Upload audio or generate music to populate the mixer
              </div>
            </div>
          </div>
        ) : (
          <div
            className="grid min-h-0 flex-1 gap-px p-px"
            style={{
              gridTemplateColumns: `repeat(${channels.length}, 1fr)`,
              background: "var(--hairline)",
            }}
          >
            {channels.map((ch) => {
              const scale =
                ch.master
                  ? 1
                  : ch.kind === "music"
                    ? 0.85
                    : ch.kind === "speech"
                      ? 0.95
                      : 0.85;
              return (
                <MixerChannel
                  key={ch.id}
                  channel={ch}
                  level={Math.min(1, meterLevel * scale)}
                  peak={Math.min(1, meterPeak * scale)}
                />
              );
            })}
          </div>
        )}
      </div>

      <div className="nle-scroll flex min-h-0 flex-col gap-2 bg-panel p-3">
        <SectionHead>Levels</SectionHead>
        {channels.length === 0 ? (
          <div className="text-[10.5px] text-fg-muted">No channels.</div>
        ) : (
          channels.map((ch) => (
            <Row key={ch.id} label={ch.name}>
              <span className="font-mono text-[11px]">
                {ch.vol >= 0 ? "+" : ""}
                {ch.vol.toFixed(1)} dB
              </span>
            </Row>
          ))
        )}

        <SectionHead className="pt-1.5">Auto-duck</SectionHead>
        <Row label="On dialogue"><Switch on={true} size="sm" /></Row>
        <Row label="Threshold"><span className="font-mono text-[11px]">-18 dB</span></Row>
        <Row label="Ratio"><span className="font-mono text-[11px]">3.5:1</span></Row>
        <Row label="Attack"><span className="font-mono text-[11px]">5ms</span></Row>
        <Row label="Release"><span className="font-mono text-[11px]">120ms</span></Row>

        <SectionHead className="pt-1.5">Generation</SectionHead>
        <Row label="Provider"><span className="text-[11px]">Lyria</span></Row>
      </div>
    </div>
  );
}

function EmptyAudio() {
  return (
    <div className="flex flex-col items-center gap-1.5 px-2 py-5 text-center">
      <Music className="size-7 text-fg-faint" />
      <div className="text-[11px] text-fg-muted">No audio yet</div>
      <div className="text-[10px] text-fg-subtle">
        Upload audio in Assets, or run Generate with Lyria
      </div>
    </div>
  );
}

function MusicRow({
  track,
  playing,
  onToggle,
}: {
  track: MusicTrackDisplay;
  playing: boolean;
  onToggle: () => void;
}) {
  return (
    <div
      onClick={onToggle}
      className="flex cursor-pointer items-center gap-1.5 rounded-sm bg-panel-2 p-1.5 hover:bg-panel-3"
      style={playing ? { boxShadow: "0 0 0 1px var(--accent)" } : undefined}
    >
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          onToggle();
        }}
        aria-label={playing ? "Pause audition" : "Play audition"}
        className="grid size-5 shrink-0 place-items-center rounded-sm"
        style={{
          background: playing ? "var(--accent)" : "var(--bg-panel-3)",
          color: playing ? "#fff" : "var(--fg-muted)",
        }}
      >
        {playing ? (
          <Pause className="size-2.5" fill="currentColor" />
        ) : (
          <Play className="size-2.5" fill="currentColor" />
        )}
      </button>
      <div className="min-w-0 flex-1">
        <div className="truncate text-[11px] font-medium text-fg-strong">{track.name}</div>
        <div className="font-mono text-[9px] text-fg-muted">{track.meta}</div>
      </div>
      <Waveform kind="music" width={40} height={18} color="rgba(74,158,255,0.5)" />
    </div>
  );
}

function MixerChannel({
  channel,
  level,
  peak,
}: {
  channel: MixerChannelData;
  level: number;
  peak: number;
}) {
  return (
    <div className="flex min-w-0 flex-col gap-2 bg-panel px-2.5 py-3">
      <div
        className="text-center text-[10px] font-semibold uppercase tracking-wider"
        style={{ color: channel.master ? "var(--accent)" : "var(--fg-default)" }}
      >
        {channel.name}
      </div>

      <div className="flex items-center gap-1.5">
        <span className="text-[9px] text-fg-subtle">L</span>
        <Slider value={channel.pan} min={-50} max={50} bipolar showVal={false} />
        <span className="text-[9px] text-fg-subtle">R</span>
      </div>

      <div className="flex flex-1 justify-center gap-2 py-1.5" style={{ minHeight: 0 }}>
        <Fader value={channel.vol} />
        <AudioMeter level={level} peak={peak} height="100%" />
        {(channel.kind === "music" || channel.master) && (
          <AudioMeter level={level * 0.95} peak={peak} height="100%" />
        )}
      </div>

      <div className="flex justify-center gap-0.5">
        <ChannelButton>M</ChannelButton>
        <ChannelButton>S</ChannelButton>
        <ChannelButton>R</ChannelButton>
      </div>

      <div
        className="rounded-sm py-0.5 text-center font-mono text-[10px] text-fg-default"
        style={{ background: "#0a0a0c" }}
      >
        {channel.vol >= 0 ? "+" : ""}
        {channel.vol.toFixed(1)} dB
      </div>

      {channel.ducked && (
        <div className="flex items-center justify-center gap-1 text-center text-[9px] text-accent">
          <AudioLines className="size-2.5" />
          ducking
        </div>
      )}
    </div>
  );
}

function Fader({ value = 0 }: { value?: number }) {
  const pos = 0.7 + (value / 60) * 0.7;
  const ticks = [0, 0.1, 0.2, 0.3, 0.5, 0.7, 1];
  return (
    <div
      className="relative flex w-7 flex-col rounded-sm"
      style={{ background: "#0a0a0c" }}
    >
      {ticks.map((t) => (
        <div
          key={`tick-${t}`}
          className="absolute inset-x-0 h-px"
          style={{
            top: `${(1 - t) * 100}%`,
            background: t === 0.7 ? "var(--accent)" : "rgba(255,255,255,0.15)",
          }}
        />
      ))}
      {ticks.map((t) => (
        <div
          key={`label-${t}`}
          className="absolute left-1/2 font-mono text-[7px] text-fg-faint"
          style={{
            top: `${(1 - t) * 100}%`,
            transform: "translate(2px, -50%)",
          }}
        >
          {t === 0
            ? "-inf"
            : t === 0.7
              ? "0"
              : t < 0.7
                ? "-" + Math.round((0.7 - t) * 60)
                : "+" + Math.round((t - 0.7) * 60)}
        </div>
      ))}
      <div
        className="absolute -inset-x-0.5 cursor-ns-resize rounded-sm border border-border-strong"
        style={{
          top: `${(1 - pos) * 100}%`,
          height: 14,
          background: "var(--bg-panel-4)",
          transform: "translateY(-50%)",
        }}
      >
        <div className="absolute inset-x-0 top-1/2 h-px bg-accent" />
      </div>
    </div>
  );
}

function ChannelButton({ children }: { children: React.ReactNode }) {
  return (
    <button
      type="button"
      className="inline-flex h-[18px] min-w-[22px] items-center justify-center rounded-sm bg-panel-2 px-1.5 text-[10px] text-fg-default hover:bg-panel-3"
    >
      {children}
    </button>
  );
}

function PanelTab({
  icon,
  active,
  children,
}: {
  icon: React.ReactNode;
  active?: boolean;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      className={`inline-flex h-[22px] items-center gap-1 rounded-sm px-2 text-[10.5px] ${active ? "bg-panel-3 text-fg-strong" : "text-fg-muted hover:text-fg-default"}`}
    >
      {icon}
      {children}
    </button>
  );
}

function SectionHead({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={`text-[9px] font-semibold uppercase tracking-wider text-fg-subtle ${className}`}
    >
      {children}
    </div>
  );
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-3 py-0.5 text-[11px]">
      <span className="text-fg-muted">{label}</span>
      <div className="flex min-w-0 justify-end">{children}</div>
    </div>
  );
}
