import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Search,
  Plus,
  Image as ImageIcon,
  Layers,
  Film,
  Columns2,
  SplitSquareHorizontal,
} from "lucide-react";
import { ClipThumb } from "@/components/atoms/ClipThumb";
import { Slider } from "@/components/atoms/Slider";
import { useEditorStore } from "@/stores/editor-store";
import type { Clip, ClipColor, LutName } from "@/types/timeline";
import { DEFAULT_CLIP_COLOR } from "@/types/timeline";
import { colorToCssFilter, lutThumbFilter } from "@/lib/color-grade";

interface LutPreset {
  id: LutName;
  name: string;
  palette: number;
}

const LUT_PRESETS: ReadonlyArray<LutPreset> = [
  { id: "neutral", name: "Neutral", palette: 0 },
  { id: "teal-orange", name: "Teal Orange", palette: 3 },
  { id: "mono", name: "Mono", palette: 5 },
  { id: "warm", name: "Warm", palette: 9 },
  { id: "cool", name: "Cool", palette: 4 },
  { id: "high-contrast", name: "High Contrast", palette: 11 },
];

type SliderKey =
  | "exposure"
  | "contrast"
  | "highlights"
  | "shadows"
  | "saturation"
  | "vibrance"
  | "temp"
  | "tint";

interface SliderSpec {
  id: SliderKey;
  label: string;
  min: number;
  max: number;
  bipolar: boolean;
}

const SLIDER_SPECS: ReadonlyArray<SliderSpec> = [
  { id: "exposure", label: "Exposure", min: -100, max: 100, bipolar: true },
  { id: "contrast", label: "Contrast", min: -100, max: 100, bipolar: true },
  { id: "highlights", label: "Highlights", min: -100, max: 100, bipolar: true },
  { id: "shadows", label: "Shadows", min: -100, max: 100, bipolar: true },
  { id: "saturation", label: "Saturation", min: -100, max: 100, bipolar: true },
  { id: "vibrance", label: "Vibrance", min: -100, max: 100, bipolar: true },
  { id: "temp", label: "Temp", min: -1000, max: 1000, bipolar: true },
  { id: "tint", label: "Tint", min: -100, max: 100, bipolar: true },
];

interface ParadeChannel {
  color: string;
  heights: number[];
}

function computeParadeFromClip(clip: Clip | null): ParadeChannel[] {
  const seed = clip ? clip.id : "";
  let h = 0;
  for (let i = 0; i < seed.length; i += 1) {
    h = (h * 31 + seed.charCodeAt(i)) >>> 0;
  }
  const cols: { color: string; base: number }[] = [
    { color: "#e64040", base: 0.45 },
    { color: "#4ec070", base: 0.55 },
    { color: "#4a9eff", base: 0.5 },
  ];
  return cols.map(({ color, base }, ci) => {
    const heights: number[] = [];
    for (let i = 0; i < 12; i += 1) {
      const wobble = ((h ^ (i * 17 + ci * 71)) % 100) / 100;
      heights.push(clip ? Math.max(0.18, Math.min(0.95, base + (wobble - 0.5) * 0.3)) : 0.08);
    }
    return { color, heights };
  });
}

function clipColorOrDefault(clip: Clip | null): ClipColor {
  if (!clip) return { ...DEFAULT_CLIP_COLOR };
  return { ...DEFAULT_CLIP_COLOR, ...(clip.color ?? {}) };
}

type ViewMode = "two-up" | "split";

export function ColorMode() {
  const [search, setSearch] = useState("");
  const [viewMode, setViewMode] = useState<ViewMode>("two-up");
  const timeline = useEditorStore((s) => s.timeline);
  const selectedClipId = useEditorStore((s) => s.selectedClipId);
  const updateClipColor = useEditorStore((s) => s.updateClipColor);
  const applyColorPatchToAllClips = useEditorStore((s) => s.applyColorPatchToAllClips);
  const applyLutToAllClips = useEditorStore((s) => s.applyLutToAllClips);
  const applyLutToClip = useEditorStore((s) => s.applyLutToClip);
  const selectClip = useEditorStore((s) => s.selectClip);
  const assets = useEditorStore((s) => s.assets);
  const activeAssetId = useEditorStore((s) => s.activeAssetId);
  const playhead = useEditorStore((s) => s.playhead);

  const selectedClip = useMemo(() => {
    if (!selectedClipId || !timeline) return null;
    for (const track of timeline.tracks) {
      const found = track.clips?.find((c) => c.id === selectedClipId);
      if (found) return found;
    }
    return null;
  }, [selectedClipId, timeline]);

  const firstClip = useMemo(() => {
    if (!timeline) return null;
    for (const track of timeline.tracks) {
      if (track.kind !== "video") continue;
      const c = track.clips?.[0];
      if (c) return c;
    }
    return null;
  }, [timeline]);

  const previewClip = selectedClip ?? firstClip;

  useEffect(() => {
    if (!selectedClipId && firstClip) {
      selectClip(firstClip.id);
    }
  }, [selectedClipId, firstClip, selectClip]);

  const activeColor = useMemo(() => clipColorOrDefault(previewClip), [previewClip]);
  const activeLut: LutName = activeColor.lut ?? "neutral";

  const previewPalette = pickClipPalette(timeline);
  const parade = useMemo(() => computeParadeFromClip(previewClip), [previewClip]);

  const visibleLuts = search
    ? LUT_PRESETS.filter((l) => l.name.toLowerCase().includes(search.toLowerCase()))
    : LUT_PRESETS;
  const activePreset = LUT_PRESETS.find((l) => l.id === activeLut) ?? LUT_PRESETS[0];

  const applyLut = useCallback(
    (lut: LutName) => {
      if (selectedClip) {
        applyLutToClip(selectedClip.id, lut);
      } else {
        applyLutToAllClips(lut);
      }
    },
    [selectedClip, applyLutToClip, applyLutToAllClips],
  );

  const setSliderValue = useCallback(
    (key: SliderKey, v: number) => {
      const patch = { [key]: v } as Partial<ClipColor>;
      if (selectedClip) {
        updateClipColor(selectedClip.id, patch);
      } else {
        applyColorPatchToAllClips(patch);
      }
    },
    [selectedClip, updateClipColor, applyColorPatchToAllClips],
  );

  const setWheelValue = useCallback(
    (key: "lift" | "gamma" | "gain", v: number) => {
      const clamped = Math.max(0, Math.min(2, v));
      const patch = { [key]: clamped } as Partial<ClipColor>;
      if (selectedClip) {
        updateClipColor(selectedClip.id, patch);
      } else {
        applyColorPatchToAllClips(patch);
      }
    },
    [selectedClip, updateClipColor, applyColorPatchToAllClips],
  );

  const previewFilter = colorToCssFilter(activeColor) || "none";

  const previewAssetId = previewClip?.source ?? activeAssetId ?? assets[0]?.id ?? null;
  const previewAsset = previewAssetId
    ? assets.find((a) => a.id === previewAssetId) ?? null
    : null;
  const previewUrl = previewAsset?.signedUrl ?? "";

  const previewSeek = useMemo(() => {
    if (!previewClip) return 0;
    if (
      playhead >= previewClip.start &&
      playhead < previewClip.start + (previewClip.out - previewClip.in)
    ) {
      return previewClip.in + (playhead - previewClip.start);
    }
    return previewClip.in;
  }, [previewClip, playhead]);

  const beforeVideoRef = useRef<HTMLVideoElement | null>(null);
  const afterVideoRef = useRef<HTMLVideoElement | null>(null);

  useEffect(() => {
    for (const v of [beforeVideoRef.current, afterVideoRef.current]) {
      if (!v) continue;
      if (Math.abs(v.currentTime - previewSeek) > 0.2) {
        try {
          v.currentTime = previewSeek;
        } catch {
          void 0;
        }
      }
    }
  }, [previewSeek, previewUrl, viewMode]);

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
              const isActive = l.id === activeLut;
              return (
                <button
                  key={l.id}
                  type="button"
                  onClick={() => applyLut(l.id)}
                  aria-label={`Apply ${l.name} LUT`}
                  data-active={isActive ? "true" : "false"}
                  className="cursor-pointer p-0.5"
                  style={{
                    border: `1.5px solid ${isActive ? "var(--accent)" : "transparent"}`,
                  }}
                >
                  <div
                    style={{
                      width: "100%",
                      aspectRatio: "16 / 9",
                      filter: lutThumbFilter(l.id),
                    }}
                  >
                    <ClipThumb palette={l.palette} style={{ width: "100%", height: "100%" }} />
                  </div>
                  <div
                    className={`mt-0.5 text-center font-mono text-[9.5px] ${isActive ? "text-fg-strong" : "text-fg-muted"}`}
                  >
                    {l.name}
                  </div>
                </button>
              );
            })}
            {visibleLuts.length === 0 && (
              <div className="col-span-2 py-3 text-center text-[10px] text-fg-muted">
                No LUTs match
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="flex min-h-0 flex-col bg-panel">
        <div className="flex h-7 shrink-0 items-center gap-1 border-b border-hairline px-2">
          <PanelTab icon={<ImageIcon className="size-3" />} active>Preview</PanelTab>
          <PanelTab icon={<Layers className="size-3" />}>Nodes</PanelTab>
          <PanelTab icon={<Film className="size-3" />}>Gallery</PanelTab>
          <div className="flex-1" />
          <div className="flex h-[18px] overflow-hidden rounded-sm border border-hairline">
            <ViewModeButton
              active={viewMode === "two-up"}
              onClick={() => setViewMode("two-up")}
              icon={<Columns2 className="size-3" />}
              label="2-Up"
            />
            <ViewModeButton
              active={viewMode === "split"}
              onClick={() => setViewMode("split")}
              icon={<SplitSquareHorizontal className="size-3" />}
              label="Split"
            />
          </div>
        </div>
        <div className="relative min-h-0 flex-1 p-3" style={{ background: "#0a0a0c" }}>
          {!timeline ? (
            <div className="grid h-full place-items-center">
              <div className="text-center">
                <ImageIcon className="mx-auto size-7 text-fg-faint" />
                <div className="mt-2 text-[11px] text-fg-muted">
                  Open a project to preview colour grades
                </div>
              </div>
            </div>
          ) : viewMode === "two-up" ? (
            <div className="flex h-full min-h-0 items-center justify-center gap-3">
              <ViewerTile
                label="SOURCE"
                videoRef={beforeVideoRef}
                previewUrl={previewUrl}
                previewSeek={previewSeek}
                palette={previewPalette}
                filter="saturate(0.5) brightness(0.8)"
                isFallback
              />
              <ViewerTile
                label={`OUTPUT - ${activePreset?.name ?? ""}`}
                videoRef={afterVideoRef}
                previewUrl={previewUrl}
                previewSeek={previewSeek}
                palette={previewPalette}
                filter={previewFilter}
                accent
              />
            </div>
          ) : (
            <div className="relative mx-auto h-full max-h-full" style={{ aspectRatio: "16 / 9" }}>
              {previewUrl ? (
                <>
                  <video
                    ref={beforeVideoRef}
                    src={previewUrl}
                    muted
                    playsInline
                    preload="auto"
                    className="absolute inset-0 size-full bg-black object-contain"
                    onLoadedMetadata={(e) => {
                      try {
                        e.currentTarget.currentTime = previewSeek;
                      } catch {
                        void 0;
                      }
                    }}
                  />
                  <div
                    className="pointer-events-none absolute inset-y-0 left-1/2 right-0"
                    style={{
                      backdropFilter: previewFilter,
                      WebkitBackdropFilter: previewFilter,
                      background: "rgba(0,0,0,0.001)",
                    }}
                  />
                </>
              ) : (
                <>
                  <div
                    className="absolute inset-0"
                    style={{ filter: "saturate(0.5) brightness(0.8)" }}
                  >
                    <ClipThumb palette={previewPalette} style={{ width: "100%", height: "100%" }} />
                  </div>
                  <div className="absolute inset-y-0 right-0 left-1/2 overflow-hidden">
                    <div
                      style={{
                        width: "200%",
                        height: "100%",
                        marginLeft: "-100%",
                        filter: previewFilter,
                      }}
                    >
                      <ClipThumb
                        palette={previewPalette}
                        style={{ width: "100%", height: "100%" }}
                      />
                    </div>
                  </div>
                </>
              )}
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
                AFTER - {activePreset?.name}
              </div>
            </div>
          )}
        </div>
      </div>

      <div
        className="grid min-h-0 grid-cols-[auto_1px_1fr_1px_auto] items-stretch gap-5 border-t border-hairline bg-panel px-3.5 py-3"
        style={{ height: 200 }}
      >
        <div className="flex flex-col gap-1.5">
          <SectionHead>Selection</SectionHead>
          <div className="flex flex-1 items-center gap-2">
            <div className="flex w-32 flex-col gap-1 rounded-sm bg-panel-2 p-1.5 text-[10px]">
              <div className="font-medium text-fg-default">
                {selectedClip
                  ? selectedClip.source.split("/").pop()
                  : previewClip
                    ? "all clips"
                    : "no clips"}
              </div>
              <div className="font-mono text-[9px] text-fg-muted">
                {selectedClip
                  ? `${selectedClip.in.toFixed(2)}s -> ${selectedClip.out.toFixed(2)}s`
                  : previewClip
                    ? "grading all clips"
                    : "upload media to begin"}
              </div>
            </div>
          </div>
        </div>

        <div className="w-px bg-hairline" />

        <div className="flex gap-6">
          <ColorWheels
            disabled={!previewClip}
            lift={activeColor.lift}
            gamma={activeColor.gamma}
            gain={activeColor.gain}
            onChange={setWheelValue}
          />
          <div className="grid flex-1 grid-cols-2 items-center gap-x-6 gap-y-1">
            {SLIDER_SPECS.map((spec) => {
              const value = activeColor[spec.id];
              return (
                <div key={spec.id} className="flex flex-col gap-0.5">
                  <div className="flex justify-between text-[10px]">
                    <span className="text-fg-muted">{spec.label}</span>
                    <span className="font-mono text-fg-strong">
                      {value > 0 ? "+" : ""}
                      {value}
                    </span>
                  </div>
                  <Slider
                    value={value}
                    onChange={(v) => setSliderValue(spec.id, v)}
                    min={spec.min}
                    max={spec.max}
                    bipolar={spec.bipolar}
                    showVal={false}
                  />
                </div>
              );
            })}
          </div>
        </div>

        <div className="w-px bg-hairline" />

        <div className="flex flex-col gap-1">
          <SectionHead>Scope - Parade</SectionHead>
          <Parade channels={parade} />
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

function ViewModeButton({
  active,
  onClick,
  icon,
  label,
}: {
  active: boolean;
  onClick: () => void;
  icon: React.ReactNode;
  label: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`inline-flex h-full items-center gap-1 px-2 text-[10px] ${active ? "bg-accent text-white" : "bg-panel-2 text-fg-muted hover:bg-panel-3 hover:text-fg-default"}`}
    >
      {icon}
      {label}
    </button>
  );
}

interface ViewerTileProps {
  label: string;
  videoRef: React.MutableRefObject<HTMLVideoElement | null>;
  previewUrl: string;
  previewSeek: number;
  palette: number;
  filter: string;
  isFallback?: boolean;
  accent?: boolean;
}

function ViewerTile({
  label,
  videoRef,
  previewUrl,
  previewSeek,
  palette,
  filter,
  isFallback,
  accent,
}: ViewerTileProps) {
  return (
    <div
      className="relative h-full"
      style={{
        aspectRatio: "16 / 9",
        boxShadow: accent ? "0 0 0 1px var(--accent)" : "0 0 0 1px var(--border)",
      }}
    >
      {previewUrl ? (
        <video
          ref={videoRef}
          src={previewUrl}
          muted
          playsInline
          preload="auto"
          className="absolute inset-0 size-full bg-black object-contain"
          style={{ filter: filter || "none" }}
          onLoadedMetadata={(e) => {
            try {
              e.currentTarget.currentTime = previewSeek;
            } catch {
              void 0;
            }
          }}
        />
      ) : (
        <div
          className="absolute inset-0"
          style={{ filter: isFallback ? "saturate(0.5) brightness(0.8)" : filter || "none" }}
        >
          <ClipThumb palette={palette} style={{ width: "100%", height: "100%" }} />
        </div>
      )}
      <div
        className="absolute left-2 top-2 px-1.5 py-0.5 font-mono text-[9px]"
        style={{
          background: "rgba(0,0,0,0.7)",
          color: accent ? "var(--accent)" : "rgba(255,255,255,0.85)",
        }}
      >
        {label}
      </div>
    </div>
  );
}

function SectionHead({ children }: { children: React.ReactNode }) {
  return (
    <div className="text-[9px] font-semibold uppercase tracking-wider text-fg-subtle">
      {children}
    </div>
  );
}

interface WheelProps {
  name: "Lift" | "Gamma" | "Gain";
  paramKey: "lift" | "gamma" | "gain";
  value: number;
  disabled: boolean;
  onChange: (key: "lift" | "gamma" | "gain", v: number) => void;
}

function Wheel({ name, paramKey, value, disabled, onChange }: WheelProps) {
  const dragValueRef = useRef(value);

  useEffect(() => {
    dragValueRef.current = value;
  }, [value]);

  const dragging = useRef(false);
  const lastPos = useRef<{ x: number; y: number } | null>(null);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (disabled) return;
    dragging.current = true;
    lastPos.current = { x: e.clientX, y: e.clientY };
    e.currentTarget.setPointerCapture(e.pointerId);
    e.preventDefault();
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragging.current || disabled) return;
    if (!lastPos.current) {
      lastPos.current = { x: e.clientX, y: e.clientY };
      return;
    }
    const dx = e.clientX - lastPos.current.x;
    const dy = e.clientY - lastPos.current.y;
    lastPos.current = { x: e.clientX, y: e.clientY };
    const delta = (dx - dy) * 0.005;
    const next = Math.max(0, Math.min(2, dragValueRef.current + delta));
    dragValueRef.current = next;
    onChange(paramKey, next);
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    dragging.current = false;
    lastPos.current = null;
    e.currentTarget.releasePointerCapture(e.pointerId);
  };

  const handleDoubleClick = () => {
    if (disabled) return;
    onChange(paramKey, 1);
  };

  const offset = (value - 1) * 18;
  const sliderPct = (value / 2) * 100;

  return (
    <div className="flex flex-col items-center gap-1 text-center">
      <div
        role="slider"
        aria-label={`${name} wheel`}
        aria-valuemin={0}
        aria-valuemax={2}
        aria-valuenow={Number(value.toFixed(2))}
        className="relative size-[70px] rounded-full"
        style={{
          background:
            "conic-gradient(from 0deg, #d04040, #e6a040, #d6c640, #4ec070, #40b0b8, #4080d8, #a070d8, #d04040)",
          boxShadow: "inset 0 0 0 1px rgba(0,0,0,0.6), 0 0 0 1px var(--border)",
          filter: "saturate(0.6) brightness(0.9)",
          cursor: disabled ? "not-allowed" : "grab",
          touchAction: "none",
        }}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onDoubleClick={handleDoubleClick}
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
            left: "50%",
            top: "50%",
            transform: `translate(calc(-50% + ${offset}px), calc(-50% + ${-offset}px))`,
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
            left: `${Math.max(0, Math.min(100, sliderPct))}%`,
            transform: "translateX(-50%)",
            boxShadow: "0 0 2px rgba(0,0,0,0.5)",
          }}
        />
      </div>
      <div className="font-mono text-[10px] text-fg-muted">
        {name} {value.toFixed(2)}
      </div>
    </div>
  );
}

function ColorWheels({
  disabled,
  lift,
  gamma,
  gain,
  onChange,
}: {
  disabled: boolean;
  lift: number;
  gamma: number;
  gain: number;
  onChange: (key: "lift" | "gamma" | "gain", v: number) => void;
}) {
  return (
    <div className="flex gap-3.5" style={{ opacity: disabled ? 0.5 : 1 }}>
      <Wheel name="Lift" paramKey="lift" value={lift} disabled={disabled} onChange={onChange} />
      <Wheel name="Gamma" paramKey="gamma" value={gamma} disabled={disabled} onChange={onChange} />
      <Wheel name="Gain" paramKey="gain" value={gain} disabled={disabled} onChange={onChange} />
    </div>
  );
}

function Parade({ channels }: { channels: ParadeChannel[] }) {
  return (
    <div
      className="grid grid-cols-3 gap-1.5 rounded-sm p-1.5"
      style={{ background: "#0a0a0c", height: 110, minWidth: 200 }}
    >
      {channels.map((ch, i) => (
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
