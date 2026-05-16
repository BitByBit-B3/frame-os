import { useState } from "react";
import { Search, Plus, Image as ImageIcon, Layers, Film, ContrastIcon } from "lucide-react";
import { ClipThumb } from "@/components/atoms/ClipThumb";
import { Slider } from "@/components/atoms/Slider";
import { useEditorStore } from "@/stores/editor-store";

const LUTS: ReadonlyArray<{ name: string; palette: number }> = [
  { name: "Tealorange", palette: 0 },
  { name: "Vintage", palette: 1 },
  { name: "Forest", palette: 2 },
  { name: "Sunset", palette: 3 },
  { name: "Night", palette: 4 },
  { name: "Mono", palette: 5 },
  { name: "Rose", palette: 6 },
  { name: "Sage", palette: 7 },
  { name: "Dusk", palette: 8 },
  { name: "Golden Hour", palette: 9 },
  { name: "Ocean", palette: 10 },
  { name: "Bronze", palette: 11 },
];

const SLIDERS: ReadonlyArray<{ label: string; value: number }> = [
  { label: "Exposure", value: 5 },
  { label: "Contrast", value: 8 },
  { label: "Highlights", value: -12 },
  { label: "Shadows", value: 18 },
  { label: "Saturation", value: 6 },
  { label: "Vibrance", value: 14 },
  { label: "Temp", value: -200 },
  { label: "Tint", value: 4 },
];

const PARADE_CHANNELS: ReadonlyArray<{ color: string; heights: readonly number[] }> = [
  { color: "#e64040", heights: [0.3, 0.5, 0.4, 0.6, 0.8, 0.7, 0.55, 0.45, 0.5, 0.62, 0.7, 0.5] },
  { color: "#4ec070", heights: [0.4, 0.6, 0.55, 0.65, 0.85, 0.78, 0.6, 0.5, 0.55, 0.7, 0.75, 0.55] },
  { color: "#4a9eff", heights: [0.5, 0.55, 0.6, 0.7, 0.82, 0.74, 0.58, 0.48, 0.52, 0.66, 0.72, 0.5] },
];

const NODES: ReadonlyArray<{ name: string; active: boolean; palette: number }> = [
  { name: "01 - Base", active: false, palette: 0 },
  { name: "02 - Grade", active: true, palette: 3 },
  { name: "03 - LUT", active: false, palette: 6 },
];

export function ColorMode() {
  const [activeLut, setActiveLut] = useState("Tealorange");
  const [search, setSearch] = useState("");
  const timeline = useEditorStore((s) => s.timeline);
  const firstClipPalette = pickClipPalette(timeline);

  const visibleLuts = search
    ? LUTS.filter((l) => l.name.toLowerCase().includes(search.toLowerCase()))
    : LUTS;

  return (
    <div className="grid h-full min-h-0 grid-cols-[220px_1fr] grid-rows-[1fr_200px] gap-px bg-hairline">
      <div className="row-span-2 flex min-h-0 flex-col bg-panel">
        <div className="flex h-7 shrink-0 items-center gap-1.5 border-b border-hairline px-2.5">
          <ImageIcon className="size-3 text-fg-muted" />
          <span className="text-[11px] font-medium">LUT Library</span>
          <div className="flex-1" />
          <button
            type="button"
            className="grid size-5 place-items-center rounded-sm text-fg-muted hover:bg-panel-3 hover:text-fg-default"
          >
            <Plus className="size-3" />
          </button>
        </div>
        <div className="border-b border-hairline p-2">
          <div className="flex h-6 items-center gap-1.5 rounded-sm border border-hairline bg-input px-2">
            <Search className="size-3 text-fg-muted" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search LUTs..."
              className="h-5 w-full bg-transparent text-[10.5px] text-fg-default outline-none placeholder:text-fg-faint"
            />
          </div>
        </div>
        <div className="nle-scroll min-h-0 flex-1 p-2">
          <div className="mb-1.5 text-[9px] font-semibold uppercase tracking-wider text-fg-subtle">
            Looks - {visibleLuts.length}
          </div>
          <div className="grid grid-cols-2 gap-1">
            {visibleLuts.map((l) => {
              const isActive = l.name === activeLut;
              return (
                <button
                  key={l.name}
                  type="button"
                  onClick={() => setActiveLut(l.name)}
                  className="cursor-pointer p-0.5"
                  style={{
                    border: `1.5px solid ${isActive ? "var(--accent)" : "transparent"}`,
                  }}
                >
                  <ClipThumb palette={l.palette} style={{ width: "100%", aspectRatio: "16 / 9" }} />
                  <div
                    className={`mt-0.5 text-center font-mono text-[9.5px] ${isActive ? "text-fg-strong" : "text-fg-muted"}`}
                  >
                    {l.name}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      <div className="flex min-h-0 flex-col bg-panel">
        <div className="flex h-7 shrink-0 items-center gap-1 border-b border-hairline px-2">
          <PanelTab icon={<ImageIcon className="size-3" />} active>Preview</PanelTab>
          <PanelTab icon={<Layers className="size-3" />}>Nodes</PanelTab>
          <PanelTab icon={<Film className="size-3" />}>Gallery</PanelTab>
          <div className="flex-1" />
          <button
            type="button"
            className="inline-flex h-[18px] items-center gap-1 rounded-sm border border-hairline bg-panel-2 px-1.5 text-[10px] text-fg-default hover:bg-panel-3"
          >
            <ContrastIcon className="size-3" />
            Before/After
          </button>
        </div>
        <div className="relative min-h-0 flex-1 p-3" style={{ background: "#0a0a0c" }}>
          <div className="relative mx-auto h-full max-h-full" style={{ aspectRatio: "16 / 9" }}>
            <div
              className="absolute inset-0"
              style={{ filter: "saturate(0.5) brightness(0.8)" }}
            >
              <ClipThumb palette={firstClipPalette} style={{ width: "100%", height: "100%" }} />
            </div>
            <div className="absolute inset-y-0 right-0 left-1/2 overflow-hidden">
              <ClipThumb
                palette={firstClipPalette}
                style={{ width: "200%", height: "100%", marginLeft: "-100%" }}
              />
            </div>
            <div className="absolute inset-y-0 left-1/2 w-px bg-white">
              <div
                className="absolute -left-2.5 top-1/2 size-5 -translate-y-1/2 rounded-full bg-white"
                style={{ boxShadow: "0 0 0 4px rgba(0,0,0,0.4)" }}
              />
            </div>
            <div
              className="absolute left-3 top-2.5 px-2 py-0.5 font-mono text-[9px]"
              style={{ background: "rgba(0,0,0,0.65)", color: "rgba(255,255,255,0.85)" }}
            >
              BEFORE
            </div>
            <div
              className="absolute right-3 top-2.5 px-2 py-0.5 font-mono text-[9px]"
              style={{ background: "rgba(0,0,0,0.65)", color: "rgba(255,255,255,0.85)" }}
            >
              AFTER - {activeLut} LUT
            </div>
          </div>
        </div>
      </div>

      <div
        className="grid min-h-0 grid-cols-[auto_1px_1fr_1px_auto] items-stretch gap-5 border-t border-hairline bg-panel px-3.5 py-3"
        style={{ height: 200 }}
      >
        <div className="flex flex-col gap-1.5">
          <SectionHead>Nodes</SectionHead>
          <div className="flex flex-1 items-center gap-2">
            {NODES.map((n, i) => (
              <div key={n.name} className="flex items-center gap-2">
                <div
                  className="flex w-20 flex-col gap-1 rounded-sm p-1.5 text-[10px]"
                  style={{
                    background: n.active ? "var(--accent-soft)" : "var(--bg-panel-2)",
                    border: `1px solid ${n.active ? "var(--accent)" : "var(--hairline)"}`,
                  }}
                >
                  <div className="font-medium text-fg-default">{n.name}</div>
                  <ClipThumb palette={n.palette} style={{ width: "100%", aspectRatio: "16 / 9" }} />
                </div>
                {i < NODES.length - 1 && <div className="h-px w-3.5 bg-border" />}
              </div>
            ))}
            <button
              type="button"
              className="grid size-5 place-items-center rounded-sm text-fg-muted hover:bg-panel-3"
            >
              <Plus className="size-3" />
            </button>
          </div>
        </div>

        <div className="w-px bg-hairline" />

        <div className="flex gap-6">
          <ColorWheels />
          <div className="grid flex-1 grid-cols-2 items-center gap-x-6 gap-y-1">
            {SLIDERS.map((s) => (
              <div key={s.label} className="flex flex-col gap-0.5">
                <div className="flex justify-between text-[10px]">
                  <span className="text-fg-muted">{s.label}</span>
                  <span className="font-mono text-fg-strong">
                    {s.value > 0 ? "+" : ""}
                    {s.value}
                  </span>
                </div>
                <Slider value={s.value} min={-100} max={100} bipolar showVal={false} />
              </div>
            ))}
          </div>
        </div>

        <div className="w-px bg-hairline" />

        <div className="flex flex-col gap-1">
          <SectionHead>Scope - Parade</SectionHead>
          <Parade />
        </div>
      </div>
    </div>
  );
}

function pickClipPalette(timeline: ReturnType<typeof useEditorStore.getState>["timeline"]): number {
  if (!timeline) return 3;
  for (const track of timeline.tracks) {
    const clip = track.clips?.[0];
    if (clip) {
      const palette = (clip as { palette?: number }).palette;
      if (typeof palette === "number") return palette;
    }
  }
  return 3;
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

function SectionHead({ children }: { children: React.ReactNode }) {
  return (
    <div className="text-[9px] font-semibold uppercase tracking-wider text-fg-subtle">
      {children}
    </div>
  );
}

function ColorWheels() {
  return (
    <div className="flex gap-3.5">
      {["Lift", "Gamma", "Gain"].map((name, i) => (
        <div key={name} className="flex flex-col items-center gap-1 text-center">
          <div
            className="relative size-[70px] rounded-full"
            style={{
              background:
                "conic-gradient(from 0deg, #d04040, #e6a040, #d6c640, #4ec070, #40b0b8, #4080d8, #a070d8, #d04040)",
              boxShadow: "inset 0 0 0 1px rgba(0,0,0,0.6), 0 0 0 1px var(--border)",
              filter: "saturate(0.6) brightness(0.9)",
            }}
          >
            <div
              className="absolute rounded-full"
              style={{
                inset: 6,
                background:
                  "radial-gradient(circle, rgba(60,60,70,0.6), rgba(20,20,25,0.85))",
              }}
            />
            <div
              className="absolute size-2 rounded-full bg-white"
              style={{
                left: `${50 + (i - 1) * 6}%`,
                top: "50%",
                transform: "translate(-50%, -50%)",
                boxShadow: "0 0 0 1px rgba(0,0,0,0.7)",
              }}
            />
          </div>
          <div
            className="relative h-1.5 w-[70px] rounded-full border border-hairline"
            style={{ background: "linear-gradient(to right, #000, #fff)" }}
          >
            <div
              className="absolute -top-0.5 -bottom-0.5 w-0.5 bg-fg-strong"
              style={{
                left: `${i === 0 ? 8 : i === 1 ? 50 : 92}%`,
                transform: "translateX(-50%)",
                boxShadow: "0 0 2px rgba(0,0,0,0.5)",
              }}
            />
          </div>
          <div className="font-mono text-[10px] text-fg-muted">{name}</div>
        </div>
      ))}
    </div>
  );
}

function Parade() {
  return (
    <div
      className="grid grid-cols-3 gap-1.5 rounded-sm border border-hairline p-1.5"
      style={{ background: "#0a0a0c", height: 110, minWidth: 200 }}
    >
      {PARADE_CHANNELS.map((ch, i) => (
        <div key={i} className="relative flex items-end gap-px">
          {ch.heights.map((h, j) => (
            <div
              key={j}
              className="flex-1"
              style={{ height: `${h * 100}%`, background: ch.color, opacity: 0.6 }}
            />
          ))}
        </div>
      ))}
    </div>
  );
}
