import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Search,
  Plus,
  Image as ImageIcon,
  Layers,
  Film,
  Columns2,
  SplitSquareHorizontal,
  RotateCcw,
} from "lucide-react";
import { ClipThumb } from "@/components/atoms/ClipThumb";
import { Slider } from "@/components/atoms/Slider";
import { useEditorStore } from "@/stores/editor-store";
import { apiClient } from "@/lib/api";
import type { Clip, ClipColor, ColorBalance, LutName } from "@/types/timeline";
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
  const resetClipColor = useEditorStore((s) => s.resetClipColor);
  const resetAllClipsColor = useEditorStore((s) => s.resetAllClipsColor);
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

  const setWheelBalance = useCallback(
    (key: "liftBalance" | "gammaBalance" | "gainBalance", balance: ColorBalance) => {
      const patch = { [key]: balance } as Partial<ClipColor>;
      if (selectedClip) {
        updateClipColor(selectedClip.id, patch);
      } else {
        applyColorPatchToAllClips(patch);
      }
    },
    [selectedClip, updateClipColor, applyColorPatchToAllClips],
  );

  const resetGrade = useCallback(() => {
    if (selectedClip) {
      resetClipColor(selectedClip.id);
    } else {
      resetAllClipsColor();
    }
  }, [selectedClip, resetClipColor, resetAllClipsColor]);

  const previewFilter = colorToCssFilter(activeColor) || "none";

  const previewAssetId = previewClip?.source ?? activeAssetId ?? assets[0]?.id ?? null;
  const previewAsset = previewAssetId
    ? assets.find((a) => a.id === previewAssetId) ?? null
    : null;
  const previewUrl = previewAsset?.signedUrl ?? "";
  const previewStreamUrl = previewAsset
    ? `${apiClient.baseUrl}/assets/${encodeURIComponent(previewAsset.id)}/stream`
    : "";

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
          <button
            type="button"
            onClick={resetGrade}
            disabled={!previewClip}
            title={selectedClip ? "Reset this clip's grade" : "Reset all clips' grade"}
            className="mr-1 inline-flex h-[18px] items-center gap-1 rounded-sm border border-hairline bg-panel-2 px-1.5 text-[10px] text-fg-default hover:bg-panel-3 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <RotateCcw className="size-3" />
            Reset
          </button>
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
            liftBalance={activeColor.liftBalance}
            gammaBalance={activeColor.gammaBalance}
            gainBalance={activeColor.gainBalance}
            onValueChange={setWheelValue}
            onBalanceChange={setWheelBalance}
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
          <SectionHead>Scope - RGB Parade</SectionHead>
          <Parade
            videoRef={beforeVideoRef}
            previewUrl={previewStreamUrl}
            width={240}
            height={140}
          />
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

type WheelKey = "lift" | "gamma" | "gain";
type WheelBalanceKey = "liftBalance" | "gammaBalance" | "gainBalance";

interface WheelProps {
  name: "Lift" | "Gamma" | "Gain";
  paramKey: WheelKey;
  balanceKey: WheelBalanceKey;
  value: number;
  balance: ColorBalance;
  disabled: boolean;
  onValueChange: (key: WheelKey, v: number) => void;
  onBalanceChange: (key: WheelBalanceKey, b: ColorBalance) => void;
}

const WHEEL_DIAMETER = 78;
const WHEEL_RADIUS = WHEEL_DIAMETER / 2 - 5;

function Wheel({
  name,
  paramKey,
  balanceKey,
  value,
  balance,
  disabled,
  onValueChange,
  onBalanceChange,
}: WheelProps) {
  const wheelRef = useRef<HTMLDivElement | null>(null);
  const sliderRef = useRef<HTMLDivElement | null>(null);
  const valueRef = useRef(value);

  useEffect(() => {
    valueRef.current = value;
  }, [value]);

  const wheelDragging = useRef(false);
  const sliderDragging = useRef(false);

  const updateBalanceFromPointer = (clientX: number, clientY: number) => {
    const el = wheelRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    let dx = (clientX - cx) / WHEEL_RADIUS;
    let dy = (clientY - cy) / WHEEL_RADIUS;
    const len = Math.hypot(dx, dy);
    if (len > 1) {
      dx /= len;
      dy /= len;
    }
    onBalanceChange(balanceKey, { x: Number(dx.toFixed(3)), y: Number(dy.toFixed(3)) });
  };

  const handleWheelPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (disabled) return;
    wheelDragging.current = true;
    e.currentTarget.setPointerCapture(e.pointerId);
    updateBalanceFromPointer(e.clientX, e.clientY);
    e.preventDefault();
  };

  const handleWheelPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!wheelDragging.current || disabled) return;
    updateBalanceFromPointer(e.clientX, e.clientY);
  };

  const handleWheelPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    wheelDragging.current = false;
    e.currentTarget.releasePointerCapture(e.pointerId);
  };

  const handleWheelDoubleClick = () => {
    if (disabled) return;
    onBalanceChange(balanceKey, { x: 0, y: 0 });
  };

  const updateSliderFromPointer = (clientX: number) => {
    const el = sliderRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    if (rect.width <= 0) return;
    const ratio = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
    const next = Number((ratio * 2).toFixed(3));
    valueRef.current = next;
    onValueChange(paramKey, next);
  };

  const handleSliderPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (disabled) return;
    sliderDragging.current = true;
    e.currentTarget.setPointerCapture(e.pointerId);
    updateSliderFromPointer(e.clientX);
    e.preventDefault();
  };

  const handleSliderPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!sliderDragging.current || disabled) return;
    updateSliderFromPointer(e.clientX);
  };

  const handleSliderPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    sliderDragging.current = false;
    e.currentTarget.releasePointerCapture(e.pointerId);
  };

  const handleSliderDoubleClick = () => {
    if (disabled) return;
    onValueChange(paramKey, 1);
  };

  const puckX = balance.x * WHEEL_RADIUS;
  const puckY = balance.y * WHEEL_RADIUS;
  const sliderPct = (value / 2) * 100;

  return (
    <div className="flex flex-col items-center gap-1 text-center">
      <div
        ref={wheelRef}
        role="slider"
        aria-label={`${name} balance`}
        aria-valuemin={-1}
        aria-valuemax={1}
        aria-valuenow={Number(balance.x.toFixed(2))}
        className="relative rounded-full"
        style={{
          width: WHEEL_DIAMETER,
          height: WHEEL_DIAMETER,
          background:
            "conic-gradient(from 0deg, #d04040, #e6a040, #d6c640, #4ec070, #40b0b8, #4080d8, #a070d8, #d04040)",
          boxShadow:
            "inset 0 0 0 1px rgba(0,0,0,0.6), 0 0 0 1px var(--border), inset 0 0 12px rgba(0,0,0,0.4)",
          filter: "saturate(0.85)",
          cursor: disabled ? "not-allowed" : "grab",
          touchAction: "none",
        }}
        onPointerDown={handleWheelPointerDown}
        onPointerMove={handleWheelPointerMove}
        onPointerUp={handleWheelPointerUp}
        onPointerCancel={handleWheelPointerUp}
        onDoubleClick={handleWheelDoubleClick}
      >
        <div
          className="absolute rounded-full"
          style={{
            inset: 5,
            background:
              "radial-gradient(circle at 50% 50%, rgba(120,120,135,0.18), rgba(15,15,20,0.92))",
          }}
        />
        <div
          className="pointer-events-none absolute size-2 rounded-full bg-white"
          style={{
            left: "50%",
            top: "50%",
            transform: `translate(calc(-50% + ${puckX}px), calc(-50% + ${puckY}px))`,
            boxShadow: "0 0 0 1px rgba(0,0,0,0.85), 0 0 4px rgba(255,255,255,0.5)",
          }}
        />
      </div>
      <div
        ref={sliderRef}
        role="slider"
        aria-label={`${name} master`}
        aria-valuemin={0}
        aria-valuemax={2}
        aria-valuenow={Number(value.toFixed(2))}
        className="relative w-[78px] rounded-full border border-hairline"
        style={{
          height: 8,
          background: "linear-gradient(to right, #0a0a0a, #f0f0f0)",
          cursor: disabled ? "not-allowed" : "ew-resize",
          touchAction: "none",
        }}
        onPointerDown={handleSliderPointerDown}
        onPointerMove={handleSliderPointerMove}
        onPointerUp={handleSliderPointerUp}
        onPointerCancel={handleSliderPointerUp}
        onDoubleClick={handleSliderDoubleClick}
      >
        <div
          className="pointer-events-none absolute -top-0.5 -bottom-0.5 w-1 rounded-sm bg-fg-strong"
          style={{
            left: `${Math.max(0, Math.min(100, sliderPct))}%`,
            transform: "translateX(-50%)",
            boxShadow: "0 0 4px rgba(0,0,0,0.7)",
          }}
        />
      </div>
      <div className="font-mono text-[10px] text-fg-muted">
        {name} {value.toFixed(2)}
      </div>
    </div>
  );
}

interface ColorWheelsProps {
  disabled: boolean;
  lift: number;
  gamma: number;
  gain: number;
  liftBalance: ColorBalance;
  gammaBalance: ColorBalance;
  gainBalance: ColorBalance;
  onValueChange: (key: WheelKey, v: number) => void;
  onBalanceChange: (key: WheelBalanceKey, b: ColorBalance) => void;
}

function ColorWheels({
  disabled,
  lift,
  gamma,
  gain,
  liftBalance,
  gammaBalance,
  gainBalance,
  onValueChange,
  onBalanceChange,
}: ColorWheelsProps) {
  return (
    <div className="flex gap-3.5" style={{ opacity: disabled ? 0.5 : 1 }}>
      <Wheel
        name="Lift"
        paramKey="lift"
        balanceKey="liftBalance"
        value={lift}
        balance={liftBalance}
        disabled={disabled}
        onValueChange={onValueChange}
        onBalanceChange={onBalanceChange}
      />
      <Wheel
        name="Gamma"
        paramKey="gamma"
        balanceKey="gammaBalance"
        value={gamma}
        balance={gammaBalance}
        disabled={disabled}
        onValueChange={onValueChange}
        onBalanceChange={onBalanceChange}
      />
      <Wheel
        name="Gain"
        paramKey="gain"
        balanceKey="gainBalance"
        value={gain}
        balance={gainBalance}
        disabled={disabled}
        onValueChange={onValueChange}
        onBalanceChange={onBalanceChange}
      />
    </div>
  );
}

interface ParadeProps {
  videoRef: React.RefObject<HTMLVideoElement | null>;
  previewUrl: string;
  width: number;
  height: number;
}

const PARADE_COLUMNS = 96;
const PARADE_SAMPLE_HEIGHT = 48;

function Parade({ videoRef, previewUrl, width, height }: ParadeProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const sampleCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const fallbackVideoRef = useRef<HTMLVideoElement | null>(null);
  const rafRef = useRef<number | null>(null);

  useEffect(() => {
    if (!previewUrl) return;
    let cancelled = false;
    let blobUrl: string | null = null;

    fetch(previewUrl)
      .then((r) => {
        if (!r.ok) throw new Error(`stream ${r.status}`);
        return r.blob();
      })
      .then((b) => {
        if (cancelled) return;
        blobUrl = URL.createObjectURL(b);
        let v = fallbackVideoRef.current;
        if (!v) {
          v = document.createElement("video");
          v.muted = true;
          v.playsInline = true;
          v.preload = "auto";
          fallbackVideoRef.current = v;
        }
        v.src = blobUrl;
        v.load();
      })
      .catch(() => {
        void 0;
      });

    return () => {
      cancelled = true;
      if (blobUrl) URL.revokeObjectURL(blobUrl);
    };
  }, [previewUrl]);

  useEffect(() => {
    const draw = () => {
      const canvas = canvasRef.current;
      const ctx = canvas?.getContext("2d");
      if (!canvas || !ctx) {
        rafRef.current = requestAnimationFrame(draw);
        return;
      }

      const dpr = Math.max(1, window.devicePixelRatio || 1);
      const pixelW = Math.floor(width * dpr);
      const pixelH = Math.floor(height * dpr);
      if (canvas.width !== pixelW || canvas.height !== pixelH) {
        canvas.width = pixelW;
        canvas.height = pixelH;
      }

      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.fillStyle = "#0a0a0c";
      ctx.fillRect(0, 0, width, height);

      const fb = fallbackVideoRef.current;
      const primary = videoRef.current;
      if (fb && primary && Number.isFinite(primary.currentTime)) {
        if (Math.abs(fb.currentTime - primary.currentTime) > 0.2) {
          try {
            fb.currentTime = primary.currentTime;
          } catch {
            void 0;
          }
        }
      }

      const reds = new Float32Array(PARADE_COLUMNS);
      const greens = new Float32Array(PARADE_COLUMNS);
      const blues = new Float32Array(PARADE_COLUMNS);

      let haveData = false;
      const candidates: (HTMLVideoElement | null)[] = [fb, primary];

      for (const v of candidates) {
        if (!v || v.videoWidth <= 0 || v.videoHeight <= 0 || v.readyState < 2) continue;
        let sample = sampleCanvasRef.current;
        if (!sample) {
          sample = document.createElement("canvas");
          sample.width = PARADE_COLUMNS;
          sample.height = PARADE_SAMPLE_HEIGHT;
          sampleCanvasRef.current = sample;
        }
        const sctx = sample.getContext("2d", { willReadFrequently: true });
        if (!sctx) continue;
        try {
          sctx.drawImage(v, 0, 0, PARADE_COLUMNS, PARADE_SAMPLE_HEIGHT);
          const data = sctx.getImageData(0, 0, PARADE_COLUMNS, PARADE_SAMPLE_HEIGHT).data;
          for (let x = 0; x < PARADE_COLUMNS; x += 1) {
            let r = 0;
            let g = 0;
            let b = 0;
            for (let y = 0; y < PARADE_SAMPLE_HEIGHT; y += 1) {
              const idx = (y * PARADE_COLUMNS + x) * 4;
              r += data[idx] ?? 0;
              g += data[idx + 1] ?? 0;
              b += data[idx + 2] ?? 0;
            }
            reds[x] = r / PARADE_SAMPLE_HEIGHT / 255;
            greens[x] = g / PARADE_SAMPLE_HEIGHT / 255;
            blues[x] = b / PARADE_SAMPLE_HEIGHT / 255;
          }
          haveData = true;
          break;
        } catch {
          void 0;
        }
      }

      const paneW = width / 3;
      const pad = 4;
      const drawChannel = (
        offsetX: number,
        values: Float32Array,
        stroke: string,
        fill: string,
      ) => {
        ctx.strokeStyle = "rgba(255,255,255,0.12)";
        ctx.lineWidth = 1;
        for (let i = 0; i <= 4; i += 1) {
          const y = pad + ((height - pad * 2) * i) / 4;
          ctx.beginPath();
          ctx.moveTo(offsetX + 2, y);
          ctx.lineTo(offsetX + paneW - 2, y);
          ctx.stroke();
        }

        if (!haveData) return;

        ctx.beginPath();
        for (let x = 0; x < PARADE_COLUMNS; x += 1) {
          const px = offsetX + 2 + ((paneW - 4) * x) / (PARADE_COLUMNS - 1);
          const py = height - pad - (height - pad * 2) * (values[x] ?? 0);
          if (x === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.lineTo(offsetX + paneW - 2, height - pad);
        ctx.lineTo(offsetX + 2, height - pad);
        ctx.closePath();
        ctx.fillStyle = fill;
        ctx.fill();

        ctx.beginPath();
        for (let x = 0; x < PARADE_COLUMNS; x += 1) {
          const px = offsetX + 2 + ((paneW - 4) * x) / (PARADE_COLUMNS - 1);
          const py = height - pad - (height - pad * 2) * (values[x] ?? 0);
          if (x === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.strokeStyle = stroke;
        ctx.lineWidth = 1.4;
        ctx.stroke();
      };

      drawChannel(0, reds, "rgba(230,80,80,0.95)", "rgba(230,80,80,0.28)");
      drawChannel(paneW, greens, "rgba(110,210,120,0.95)", "rgba(110,210,120,0.28)");
      drawChannel(paneW * 2, blues, "rgba(90,160,255,0.95)", "rgba(90,160,255,0.28)");

      ctx.strokeStyle = "rgba(255,255,255,0.18)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(paneW, 0);
      ctx.lineTo(paneW, height);
      ctx.moveTo(paneW * 2, 0);
      ctx.lineTo(paneW * 2, height);
      ctx.stroke();

      ctx.font = "9px ui-monospace, monospace";
      ctx.fillStyle = "rgba(230,80,80,0.85)";
      ctx.fillText("R", 4, 11);
      ctx.fillStyle = "rgba(110,210,120,0.9)";
      ctx.fillText("G", paneW + 4, 11);
      ctx.fillStyle = "rgba(90,160,255,0.9)";
      ctx.fillText("B", paneW * 2 + 4, 11);

      ctx.restore();
      rafRef.current = requestAnimationFrame(draw);
    };

    rafRef.current = requestAnimationFrame(draw);
    return () => {
      if (rafRef.current != null) cancelAnimationFrame(rafRef.current);
    };
  }, [videoRef, width, height]);

  return (
    <canvas
      ref={canvasRef}
      style={{
        width,
        height,
        background: "#0a0a0c",
        borderRadius: 4,
        border: "1px solid var(--hairline)",
      }}
    />
  );
}
