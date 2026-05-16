import { useEffect, useMemo, useRef, useState } from "react";
import { Captions, Sparkles, Film, ChevronDown } from "lucide-react";
import { Switch } from "@/components/atoms/Switch";
import { Swatch } from "@/components/atoms/Swatch";
import { clipPaletteAt } from "@/lib/palette";
import { fmtTC } from "@/lib/time";
import { useEditorStore } from "@/stores/editor-store";
import type { Caption } from "@/types/timeline";

interface CaptionStyleSpec {
  id: string;
  name: string;
  color: string;
  bold?: number;
  allcaps?: boolean;
  mapsTo: Caption["style"];
  highlightColor: string;
}

const STYLES: ReadonlyArray<CaptionStyleSpec> = [
  { id: "submagic", name: "Submagic", color: "#22d3ee", mapsTo: "viral", highlightColor: "#22d3ee" },
  { id: "mrbeast", name: "MrBeast", color: "#ffd60a", allcaps: true, bold: 900, mapsTo: "highlight", highlightColor: "#ffd60a" },
  { id: "hormozi", name: "Hormozi", color: "#22c55e", allcaps: true, bold: 800, mapsTo: "default", highlightColor: "#22c55e" },
  { id: "minimal", name: "Minimal", color: "#ffffff", bold: 500, mapsTo: "default", highlightColor: "#ffffff" },
  { id: "tiktok", name: "TikTok", color: "#ff0050", bold: 700, mapsTo: "viral", highlightColor: "#ff0050" },
  { id: "cinematic", name: "Cinematic", color: "#ffffff", bold: 400, mapsTo: "bg", highlightColor: "#ffffff" },
  { id: "subtitle", name: "Subtitle", color: "#ffffff", bold: 400, mapsTo: "default", highlightColor: "#ffffff" },
];

const HIGHLIGHT_COLORS = ["#ffd60a", "#22c55e", "#ef4444", "#ffffff"] as const;

function findFirstCaption(timeline: ReturnType<typeof useEditorStore.getState>["timeline"]): Caption | null {
  if (!timeline) return null;
  for (const track of timeline.tracks) {
    if (track.kind === "captions" && track.captions && track.captions.length > 0) {
      return track.captions[0] ?? null;
    }
  }
  return null;
}

function findAllCaptions(timeline: ReturnType<typeof useEditorStore.getState>["timeline"]): readonly Caption[] {
  if (!timeline) return [];
  for (const track of timeline.tracks) {
    if (track.kind === "captions" && track.captions && track.captions.length > 0) {
      return track.captions;
    }
  }
  return [];
}

const STYLE_OPTIONS: ReadonlyArray<{ id: Caption["style"]; label: string }> = [
  { id: "default", label: "Default" },
  { id: "highlight", label: "Highlight" },
  { id: "viral", label: "Viral" },
  { id: "bg", label: "BG" },
];

function buildWordTimings(text: string): number[] {
  const words = text.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];
  return words.map((w) => Math.min(1, Math.max(0.35, w.length / 8)));
}

export function CaptionsMode() {
  const [active, setActive] = useState("mrbeast");
  const [bounce, setBounce] = useState(true);
  const [perWord, setPerWord] = useState(true);
  const [highlight, setHighlight] = useState<string>("#ffd60a");
  const playhead = useEditorStore((s) => s.playhead);
  const isPlaying = useEditorStore((s) => s.isPlaying);
  const timeline = useEditorStore((s) => s.timeline);
  const setCaptionStyle = useEditorStore((s) => s.setCaptionStyle);
  const updateCaptionText = useEditorStore((s) => s.updateCaptionText);
  const applyStyleToAll = useEditorStore((s) => s.applyStyleToAll);
  const assets = useEditorStore((s) => s.assets);
  const paletteSlot = clipPaletteAt(7);

  const activePreset = STYLES.find((s) => s.id === active) ?? STYLES[0];

  const handleSelectPreset = (preset: CaptionStyleSpec) => {
    setActive(preset.id);
    setHighlight(preset.highlightColor);
    applyStyleToAll(preset.mapsTo);
  };

  const handleApplyAll = () => {
    if (activePreset) applyStyleToAll(activePreset.mapsTo);
  };

  const firstCaption = useMemo(() => findFirstCaption(timeline), [timeline]);
  const allCaptions = useMemo(() => findAllCaptions(timeline), [timeline]);

  const activeCaption = useMemo(() => {
    return allCaptions.find((c) => playhead >= c.start && playhead < c.end) ?? null;
  }, [allCaptions, playhead]);

  const activeCaptionIndex = useMemo(() => {
    if (!activeCaption) return -1;
    return allCaptions.findIndex(
      (c) => c.start === activeCaption.start && c.end === activeCaption.end,
    );
  }, [allCaptions, activeCaption]);

  const previewCaption = activeCaption ?? firstCaption;
  const captionText = previewCaption?.text ?? "";
  const captionStyleKind: Caption["style"] = previewCaption?.style ?? "default";
  const firstCaptionStyle: Caption["style"] = firstCaption?.style ?? "default";
  const wordTimings = useMemo(() => buildWordTimings(captionText), [captionText]);
  const words = captionText.trim().split(/\s+/).filter(Boolean);

  const captionProgress = useMemo(() => {
    if (!activeCaption) return 0.5;
    const dur = Math.max(0.001, activeCaption.end - activeCaption.start);
    return Math.max(0, Math.min(1, (playhead - activeCaption.start) / dur));
  }, [activeCaption, playhead]);

  const highlightWordIdx = words.length > 0
    ? Math.min(words.length - 1, Math.floor(captionProgress * words.length))
    : -1;
  const styledMidWord = words[highlightWordIdx] ?? "";

  const previewClip = useMemo(() => {
    if (!timeline) return null;
    for (const track of timeline.tracks) {
      if (track.kind !== "video") continue;
      const found = track.clips?.find(
        (c) => playhead >= c.start && playhead < c.start + (c.out - c.in),
      );
      if (found) return found;
      const first = track.clips?.[0];
      if (first) return first;
    }
    return null;
  }, [timeline, playhead]);

  const previewAssetId = previewClip?.source ?? assets[0]?.id ?? null;
  const previewAsset = previewAssetId
    ? assets.find((a) => a.id === previewAssetId) ?? null
    : null;
  const previewUrl = previewAsset?.signedUrl ?? "";

  const previewSeek = useMemo(() => {
    if (!previewClip) return playhead;
    if (
      playhead >= previewClip.start &&
      playhead < previewClip.start + (previewClip.out - previewClip.in)
    ) {
      return previewClip.in + (playhead - previewClip.start);
    }
    return previewClip.in;
  }, [previewClip, playhead]);

  const videoRef = useRef<HTMLVideoElement | null>(null);

  useEffect(() => {
    const v = videoRef.current;
    if (!v) return;
    if (Math.abs(v.currentTime - previewSeek) > 0.15) {
      try {
        v.currentTime = previewSeek;
      } catch {
        void 0;
      }
    }
  }, [previewSeek, previewUrl]);

  useEffect(() => {
    const v = videoRef.current;
    if (!v) return;
    if (isPlaying) {
      const p = v.play();
      if (p && typeof p.catch === "function") p.catch(() => void 0);
    } else {
      v.pause();
    }
  }, [isPlaying, previewUrl]);

  return (
    <div className="grid h-full min-h-0 grid-cols-[220px_1fr_240px] gap-px bg-hairline">
      <div className="flex min-h-0 flex-col bg-panel">
        <div className="flex h-7 shrink-0 items-center gap-1.5 border-b border-hairline px-2.5">
          <Captions className="size-3 text-fg-muted" />
          <span className="text-[11px] font-medium">Caption Styles</span>
        </div>
        <div className="border-b border-hairline p-2">
          <button
            type="button"
            onClick={handleApplyAll}
            disabled={!firstCaption}
            className="inline-flex h-6 w-full items-center justify-center gap-1 rounded-sm bg-accent px-2 text-[11px] font-medium text-white hover:bg-accent-hover disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Sparkles className="size-3" />
            Re-style all
          </button>
        </div>
        <div className="nle-scroll min-h-0 flex-1 p-2">
          <div className="flex flex-col gap-1">
            {STYLES.map((s) => {
              const isActive = active === s.id;
              const highlightStyles = ["mrbeast", "tiktok", "submagic"].includes(s.id);
              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => handleSelectPreset(s)}
                  className="cursor-pointer p-0.5 text-left"
                  style={{
                    border: `1.5px solid ${isActive ? "var(--accent)" : "transparent"}`,
                  }}
                >
                  <div
                    className="relative grid h-12 place-items-center rounded-sm"
                    style={{ background: "#0a0a0c" }}
                  >
                    <div
                      style={{
                        fontFamily: "Inter",
                        fontSize: 12,
                        fontWeight: s.bold ?? 800,
                        color: highlightStyles ? "#fff" : s.color,
                        textTransform: s.allcaps ? "uppercase" : "none",
                        letterSpacing: s.allcaps ? "-0.01em" : 0,
                        textShadow: s.id === "cinematic" ? "0 1px 4px rgba(0,0,0,0.6)" : "none",
                      }}
                    >
                      this{" "}
                      <span
                        style={{
                          background: highlightStyles ? s.color : "transparent",
                          color: highlightStyles ? "#000" : s.color,
                          padding: highlightStyles ? "0 4px" : 0,
                          borderRadius: 2,
                        }}
                      >
                        {s.allcaps ? "CHANGES" : "changes"}
                      </span>
                    </div>
                    <div
                      className="absolute bottom-[3px] left-[5px] font-mono text-[8.5px]"
                      style={{
                        color: "rgba(255,255,255,0.55)",
                        fontWeight: 500,
                        letterSpacing: "0.04em",
                      }}
                    >
                      {s.name}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      <div className="flex min-h-0 flex-col bg-panel">
        <div className="flex h-7 shrink-0 items-center gap-1 border-b border-hairline px-2">
          <PanelTab icon={<Captions className="size-3" />} active>Caption Preview</PanelTab>
          <PanelTab icon={<Film className="size-3" />}>Program</PanelTab>
          <div className="flex-1" />
          <button
            type="button"
            className="inline-flex h-[18px] items-center gap-1 rounded-sm bg-panel-2 px-1.5 text-[10px] text-fg-default hover:bg-panel-3"
          >
            All clips
            <ChevronDown className="size-2.5" />
          </button>
        </div>
        <div
          className="flex min-h-0 flex-1 items-center justify-center p-4"
          style={{ background: "#0a0a0c" }}
        >
          <div
            className="relative h-full max-w-full overflow-hidden"
            style={{
              aspectRatio: "9 / 16",
              background: previewUrl
                ? "#000"
                : `linear-gradient(155deg, ${paletteSlot[0]}, ${paletteSlot[1]} 50%, ${paletteSlot[2]})`,
            }}
          >
            {previewUrl ? (
              <video
                ref={videoRef}
                src={previewUrl}
                muted
                playsInline
                preload="auto"
                className="absolute inset-0 size-full object-cover"
                onLoadedMetadata={(e) => {
                  try {
                    e.currentTarget.currentTime = previewSeek;
                  } catch {
                    void 0;
                  }
                }}
              />
            ) : null}
            <div
              className="pointer-events-none absolute inset-0"
              style={{
                background:
                  "radial-gradient(ellipse at 50% 50%, transparent 35%, rgba(0,0,0,0.55) 100%)",
              }}
            />
            {previewCaption ? (
              <div
                className="absolute flex justify-center text-center"
                style={{ left: 12, right: 12, bottom: "22%" }}
              >
                {captionStyleKind === "bg" ? (
                  <div
                    style={{
                      fontFamily: "Inter",
                      fontSize: 22,
                      fontWeight: 900,
                      color: "#fff",
                      letterSpacing: "-0.01em",
                      textTransform: "uppercase",
                      lineHeight: 1.15,
                      background: "rgba(0,0,0,0.7)",
                      padding: "6px 14px",
                      borderRadius: 6,
                    }}
                  >
                    {captionText}
                  </div>
                ) : (
                  <div
                    style={{
                      fontFamily: "Inter",
                      fontSize: 22,
                      fontWeight: 900,
                      color: "#fff",
                      letterSpacing: "-0.01em",
                      textTransform: "uppercase",
                      lineHeight: 1.15,
                      textShadow: "0 2px 6px rgba(0,0,0,0.7)",
                      WebkitTextStroke: "1.5px rgba(0,0,0,0.5)",
                    }}
                  >
                    {words.map((w, i) => {
                      const isHighlighted = perWord
                        ? i === highlightWordIdx && styledMidWord
                        : i === highlightWordIdx && styledMidWord;
                      if (isHighlighted) {
                        return (
                          <span key={i}>
                            <span
                              style={{
                                background: highlight,
                                color: "#000",
                                padding: "0 6px",
                                WebkitTextStroke: "0",
                                display: "inline-block",
                                transform: bounce ? "rotate(-1.5deg) scale(1.05)" : "none",
                                transition: "transform 90ms ease-out",
                              }}
                            >
                              {w}
                            </span>{" "}
                          </span>
                        );
                      }
                      return <span key={i}>{w} </span>;
                    })}
                  </div>
                )}
              </div>
            ) : (
              <div
                className="absolute flex justify-center text-center"
                style={{ left: 12, right: 12, bottom: "22%" }}
              >
                <div
                  className="rounded-sm bg-black/40 px-3 py-1.5 font-mono text-[10px] text-white/70"
                >
                  no captions at playhead
                </div>
              </div>
            )}
            {wordTimings.length > 0 && (
              <div
                className="absolute flex justify-center gap-[3px]"
                style={{ left: 12, right: 12, bottom: "17%" }}
              >
                {wordTimings.map((w, i) => (
                  <div
                    key={i}
                    style={{
                      width: w * 22,
                      height: 2,
                      background: i <= highlightWordIdx ? "var(--accent)" : "rgba(255,255,255,0.3)",
                    }}
                  />
                ))}
              </div>
            )}
            <div
              className="absolute top-2 left-2.5 font-mono text-[9px]"
              style={{
                color: "rgba(255,255,255,0.85)",
                background: "rgba(0,0,0,0.55)",
                padding: "2px 6px",
                borderRadius: 3,
              }}
            >
              9:16 - {fmtTC(playhead)}
            </div>
          </div>
        </div>
      </div>

      <div className="nle-scroll flex min-h-0 flex-col gap-2 bg-panel p-3">
        <SectionHead>Text</SectionHead>
        <textarea
          value={activeCaption?.text ?? ""}
          onChange={(e) => {
            if (activeCaptionIndex < 0) return;
            updateCaptionText(activeCaptionIndex, e.target.value);
          }}
          disabled={activeCaptionIndex < 0}
          placeholder={
            activeCaptionIndex < 0
              ? "scrub to a caption to edit"
              : "edit caption text"
          }
          rows={3}
          className="resize-none rounded-sm border border-hairline bg-input p-1.5 text-[11px] text-fg-default outline-none placeholder:text-fg-faint focus:border-accent disabled:cursor-not-allowed disabled:opacity-60"
        />

        <SectionHead className="pt-1.5">Style - {STYLES.find((s) => s.id === active)?.name ?? ""}</SectionHead>
        <Row label="Font"><span className="text-[11px]">Inter Black</span></Row>
        <Row label="Size"><span className="font-mono text-[11px]">72 pt</span></Row>
        <Row label="Case"><span className="text-[11px]">ALL CAPS</span></Row>
        <Row label="Position"><span className="text-[11px]">Lower 3rd</span></Row>
        <Row label="Style">
          <div className="flex gap-[3px]">
            {STYLE_OPTIONS.map((opt) => {
              const isActive = firstCaptionStyle === opt.id;
              const disabled = !firstCaption;
              return (
                <button
                  key={opt.id}
                  type="button"
                  disabled={disabled}
                  onClick={() => setCaptionStyle(0, opt.id)}
                  className={`inline-flex h-[18px] items-center rounded-sm px-1.5 text-[10px] ${
                    isActive
                      ? "bg-accent text-white"
                      : "bg-panel-2 text-fg-default hover:bg-panel-3"
                  } ${disabled ? "cursor-not-allowed opacity-50" : ""}`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </Row>

        <SectionHead className="pt-1.5">Highlight</SectionHead>
        <Row label="Color">
          <div className="flex gap-[3px]">
            {HIGHLIGHT_COLORS.map((c) => (
              <Swatch
                key={c}
                color={c}
                active={c === highlight}
                onClick={() => setHighlight(c)}
                size={14}
              />
            ))}
          </div>
        </Row>
        <Row label="Bounce"><Switch on={bounce} onChange={setBounce} size="sm" /></Row>
        <Row label="Per-word"><Switch on={perWord} onChange={setPerWord} size="sm" /></Row>

        <SectionHead className="pt-1.5">Animation</SectionHead>
        <Row label="In"><span className="text-[11px]">Pop</span></Row>
        <Row label="Out"><span className="text-[11px]">Fade</span></Row>
        <Row label="Speed"><span className="font-mono text-[11px]">120ms</span></Row>

        <button
          type="button"
          onClick={() => applyStyleToAll(firstCaptionStyle)}
          disabled={!firstCaption}
          className="mt-1.5 inline-flex h-7 w-full items-center justify-center gap-1 rounded-sm bg-accent px-2 text-[11px] font-medium text-white hover:bg-accent-hover disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Sparkles className="size-2.5" />
          Apply to all
        </button>
      </div>
    </div>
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
    <div className="flex items-center justify-between gap-3 py-1 text-[11px]">
      <span className="text-fg-muted">{label}</span>
      <div className="flex min-w-0 justify-end">{children}</div>
    </div>
  );
}
