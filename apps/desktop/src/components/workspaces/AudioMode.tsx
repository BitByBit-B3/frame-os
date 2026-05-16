import { useState } from "react";
import { Music, Plus, Sparkles, Loader2, Play, Layers, Activity, AudioLines } from "lucide-react";
import { AudioMeter } from "@/components/atoms/AudioMeter";
import { Slider } from "@/components/atoms/Slider";
import { Switch } from "@/components/atoms/Switch";
import { Waveform } from "@/components/atoms/Waveform";
import { apiClient } from "@/lib/api";
import { useEditorStore } from "@/stores/editor-store";

interface MusicTrack {
  name: string;
  mood: string;
  duration: string;
  bpm: number;
  active?: boolean;
}

const GENERATED_TRACKS: ReadonlyArray<MusicTrack> = [
  { name: "upbeat-corp", mood: "upbeat", duration: "1:30", bpm: 128, active: true },
  { name: "uplift-soft", mood: "cinematic", duration: "1:56", bpm: 92 },
  { name: "tense-build", mood: "tense", duration: "0:48", bpm: 140 },
];

const LIBRARY_TRACKS: ReadonlyArray<MusicTrack> = [
  { name: "morning-light", mood: "chill", duration: "2:14", bpm: 80 },
  { name: "open-skies", mood: "epic", duration: "3:01", bpm: 110 },
  { name: "lofi-room", mood: "lofi", duration: "2:48", bpm: 85 },
  { name: "cold-air", mood: "tense", duration: "1:32", bpm: 140 },
  { name: "sunset-drive", mood: "synthwave", duration: "2:48", bpm: 95 },
  { name: "gentle-hands", mood: "piano", duration: "4:20", bpm: 65 },
];

type ChannelKind = "speech" | "music" | "sfx" | "master";

interface Channel {
  name: string;
  kind: ChannelKind;
  level: number;
  peak: number;
  vol: number;
  pan: number;
  ducked?: boolean;
  master?: boolean;
}

const CHANNELS: ReadonlyArray<Channel> = [
  { name: "A1 - Dialogue", kind: "speech", level: 0.72, peak: 0.85, vol: 0, pan: 0 },
  { name: "A2 - Music", kind: "music", level: 0.42, peak: 0.5, vol: -8, pan: 0, ducked: true },
  { name: "A3 - SFX", kind: "sfx", level: 0.18, peak: 0.6, vol: -4, pan: 12 },
  { name: "Master", kind: "master", level: 0.82, peak: 0.92, vol: 0, pan: 0, master: true },
];

export function AudioMode() {
  const [generating, setGenerating] = useState(false);
  const [genError, setGenError] = useState<string | null>(null);
  const project = useEditorStore((s) => s.project);

  async function onGenerateMusic() {
    setGenError(null);
    setGenerating(true);
    try {
      await apiClient.generateMusic({
        prompt: "upbeat cinematic background music for a podcast intro",
        duration_seconds: 60,
        project_id: project?.id,
      });
    } catch (err) {
      setGenError(err instanceof Error ? err.message : String(err));
    } finally {
      setGenerating(false);
    }
  }

  return (
    <div className="grid h-full min-h-0 grid-cols-[240px_1fr_240px] gap-px bg-hairline">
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
          <button
            type="button"
            onClick={onGenerateMusic}
            disabled={generating}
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
          <SectionHead>Generated - {GENERATED_TRACKS.length}</SectionHead>
          <div className="mt-1 flex flex-col gap-1">
            {GENERATED_TRACKS.map((t) => (
              <MusicRow key={t.name} track={t} />
            ))}
          </div>
          <SectionHead className="mt-2.5">Library - {LIBRARY_TRACKS.length}</SectionHead>
          <div className="mt-1 flex flex-col gap-1">
            {LIBRARY_TRACKS.map((t) => (
              <MusicRow key={t.name} track={t} />
            ))}
          </div>
        </div>
      </div>

      <div className="flex min-h-0 flex-col bg-panel">
        <div className="flex h-7 shrink-0 items-center gap-1 border-b border-hairline px-2">
          <PanelTab icon={<Music className="size-3" />} active>Audio Mixer</PanelTab>
          <PanelTab icon={<Activity className="size-3" />}>Loudness</PanelTab>
          <PanelTab icon={<Layers className="size-3" />}>Routing</PanelTab>
          <div className="flex-1" />
          <span className="font-mono text-[10px] text-fg-muted">-12.4 LUFS - -6.2 dB peak</span>
        </div>
        <div
          className="grid min-h-0 flex-1 gap-px p-px"
          style={{
            gridTemplateColumns: `repeat(${CHANNELS.length}, 1fr)`,
            background: "var(--hairline)",
          }}
        >
          {CHANNELS.map((ch) => (
            <MixerChannel key={ch.name} channel={ch} />
          ))}
        </div>
      </div>

      <div className="nle-scroll flex min-h-0 flex-col gap-2 bg-panel p-3">
        <SectionHead>Levels</SectionHead>
        <Row label="Dialogue"><span className="font-mono text-[11px]">0.0 dB</span></Row>
        <Row label="Music"><span className="font-mono text-[11px]">-8.0 dB</span></Row>
        <Row label="SFX"><span className="font-mono text-[11px]">-4.0 dB</span></Row>
        <Row label="Master"><span className="font-mono text-[11px]">0.0 dB</span></Row>

        <SectionHead className="pt-1.5">Auto-duck</SectionHead>
        <Row label="On dialogue"><Switch on={true} size="sm" /></Row>
        <Row label="Threshold"><span className="font-mono text-[11px]">-18 dB</span></Row>
        <Row label="Ratio"><span className="font-mono text-[11px]">3.5:1</span></Row>
        <Row label="Attack"><span className="font-mono text-[11px]">5ms</span></Row>
        <Row label="Release"><span className="font-mono text-[11px]">120ms</span></Row>

        <SectionHead className="pt-1.5">Generation</SectionHead>
        <Row label="Provider"><span className="text-[11px]">Lyria</span></Row>
        <Row label="Mood"><span className="text-[11px]">Upbeat</span></Row>
        <Row label="BPM"><span className="font-mono text-[11px]">128</span></Row>

        <SectionHead className="pt-1.5">EQ</SectionHead>
        <Row label="Low"><span className="font-mono text-[11px]">+2 dB</span></Row>
        <Row label="Mid"><span className="font-mono text-[11px]">0 dB</span></Row>
        <Row label="High"><span className="font-mono text-[11px]">+1 dB</span></Row>
      </div>
    </div>
  );
}

function MusicRow({ track }: { track: MusicTrack }) {
  return (
    <div
      className="flex cursor-pointer items-center gap-1.5 rounded-sm p-1.5"
      style={{
        background: track.active ? "var(--accent-soft)" : "var(--bg-panel-2)",
        border: `1px solid ${track.active ? "var(--accent)" : "var(--hairline)"}`,
      }}
    >
      <button
        type="button"
        className="grid size-5 shrink-0 place-items-center rounded-sm"
        style={{
          background: track.active ? "var(--accent)" : "var(--bg-panel-3)",
          color: track.active ? "#fff" : "var(--fg-muted)",
        }}
      >
        <Play className="size-2.5" fill="currentColor" />
      </button>
      <div className="min-w-0 flex-1">
        <div className="truncate text-[11px] font-medium text-fg-strong">{track.name}</div>
        <div className="font-mono text-[9px] text-fg-muted">
          {track.bpm} - {track.duration}
        </div>
      </div>
      <Waveform kind="music" width={40} height={18} color="rgba(74,158,255,0.5)" />
    </div>
  );
}

function MixerChannel({ channel }: { channel: Channel }) {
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
        <AudioMeter level={channel.level} peak={channel.peak} height="100%" />
        {(channel.kind === "music" || channel.master) && (
          <AudioMeter level={channel.level * 0.95} peak={channel.peak} height="100%" />
        )}
      </div>

      <div className="flex justify-center gap-0.5">
        <ChannelButton>M</ChannelButton>
        <ChannelButton>S</ChannelButton>
        <ChannelButton>R</ChannelButton>
      </div>

      <div
        className="rounded-sm border border-hairline py-0.5 text-center font-mono text-[10px] text-fg-default"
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
      className="relative flex w-7 flex-col rounded-sm border border-hairline"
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
        <div
          className="absolute inset-x-0 top-1/2 h-px bg-accent"
        />
      </div>
    </div>
  );
}

function ChannelButton({ children }: { children: React.ReactNode }) {
  return (
    <button
      type="button"
      className="inline-flex h-[18px] min-w-[22px] items-center justify-center rounded-sm border border-hairline bg-panel-2 px-1.5 text-[10px] text-fg-default hover:bg-panel-3"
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
