import { useCallback, useEffect, useState } from "react";
import {
  X,
  Search,
  Film,
  Upload,
  RefreshCw,
  Sparkles,
  Settings,
  Download,
  Zap,
  Loader2,
} from "lucide-react";
import { ClipThumb } from "@/components/atoms/ClipThumb";
import { Chip } from "@/components/atoms/Chip";
import { Swatch } from "@/components/atoms/Swatch";
import { Switch } from "@/components/atoms/Switch";
import { apiClient } from "@/lib/api";
import { useEditorStore } from "@/stores/editor-store";

const HIGHLIGHT_COLORS = ["#ffd60a", "#22c55e", "#ef4444", "#a878ff", "#ffffff"] as const;
const STYLE_PRESETS = ["MrBeast", "Veritasium", "Mr.Money", "Minimal"] as const;

interface SourceFrame {
  id: string;
  label: string;
  time: number;
  palette: number;
}

const SOURCE_FRAMES: ReadonlyArray<SourceFrame> = [
  { id: "chapter-1", label: "Cold open", time: 0, palette: 2 },
  { id: "chapter-2", label: "Guest entrance", time: 32, palette: 3 },
  { id: "chapter-3", label: "The model", time: 88, palette: 4 },
  { id: "chapter-4", label: "Demo", time: 154, palette: 5 },
  { id: "chapter-5", label: "Funny bit", time: 218, palette: 6 },
  { id: "chapter-6", label: "Closing", time: 280, palette: 7 },
];

interface VariantSeed {
  paletteIdx: number;
  text: string;
  emo: string;
  highlight: string;
  frame: string;
  ctr: number;
}

const VARIANT_SEEDS: ReadonlyArray<VariantSeed> = [
  { paletteIdx: 7, text: "I FOUND IT", emo: "!?", highlight: "#ffd60a", frame: "guest entrance", ctr: 8.4 },
  { paletteIdx: 4, text: "THIS CHANGES EVERYTHING", emo: "++", highlight: "#22c55e", frame: "cold open", ctr: 7.9 },
  { paletteIdx: 11, text: "NOBODY EXPECTED THIS", emo: "!!", highlight: "#ff5b5b", frame: "demo", ctr: 8.1 },
  { paletteIdx: 8, text: "WAIT... WHAT?", emo: "?!", highlight: "#a878ff", frame: "funny bit", ctr: 7.6 },
  { paletteIdx: 3, text: "BEFORE YOU TRY", emo: "!", highlight: "#e6a23c", frame: "closing", ctr: 7.2 },
  { paletteIdx: 0, text: "I TRIED IT FOR 30 DAYS", emo: "**", highlight: "#ffffff", frame: "guest entrance", ctr: 6.9 },
];

interface Variant extends VariantSeed {
  generating: boolean;
  signedUrl?: string;
}

function fmtSec(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m}:${s.toString().padStart(2, "0")}`;
}

export function ThumbnailStudio() {
  const setCurrentView = useEditorStore((s) => s.setCurrentView);
  const project = useEditorStore((s) => s.project);
  const [activeIdx, setActiveIdx] = useState(2);
  const [activeFrame, setActiveFrame] = useState(SOURCE_FRAMES[1]?.id ?? "");
  const [stylePreset, setStylePreset] = useState<string>(STYLE_PRESETS[0]);
  const [hookText, setHookText] = useState("I FOUND IT");
  const [highlight, setHighlight] = useState<string>("#ffd60a");
  const [outline, setOutline] = useState(true);
  const [dropShadow, setDropShadow] = useState(true);
  const [logoOverlay, setLogoOverlay] = useState(true);
  const [subscriberCount, setSubscriberCount] = useState(false);
  const [variants, setVariants] = useState<Variant[]>(() =>
    VARIANT_SEEDS.map((v) => ({ ...v, generating: false })),
  );
  const [error, setError] = useState<string | null>(null);
  const [bulkBusy, setBulkBusy] = useState(false);

  const generateOne = useCallback(
    async (index: number) => {
      const seed = VARIANT_SEEDS[index];
      if (!seed) return;
      setVariants((curr) =>
        curr.map((v, i) => (i === index ? { ...v, generating: true } : v)),
      );
      try {
        const response = await apiClient.generateImage({
          prompt: `${stylePreset} style YouTube thumbnail with hook "${hookText}", ${seed.frame}, dramatic lighting, ${highlight} highlight color`,
          width: 1280,
          height: 720,
          project_id: project?.id,
        });
        setVariants((curr) =>
          curr.map((v, i) =>
            i === index
              ? { ...v, generating: false, signedUrl: response.signed_url }
              : v,
          ),
        );
      } catch (err) {
        setError(err instanceof Error ? err.message : String(err));
        setVariants((curr) =>
          curr.map((v, i) => (i === index ? { ...v, generating: false } : v)),
        );
      }
    },
    [stylePreset, hookText, highlight, project?.id],
  );

  async function generateAll() {
    setError(null);
    setBulkBusy(true);
    setVariants((curr) => curr.map((v) => ({ ...v, generating: true })));
    await Promise.all(VARIANT_SEEDS.map((_, i) => generateOne(i)));
    setBulkBusy(false);
  }

  useEffect(() => {
    return () => {
      setVariants(VARIANT_SEEDS.map((v) => ({ ...v, generating: false })));
    };
  }, []);

  return (
    <div className="flex h-screen w-screen flex-col bg-canvas text-fg-default">
      <header className="flex h-9 shrink-0 items-center gap-3 border-b border-hairline bg-toolbar px-3 text-[11px]">
        <div className="grid size-[18px] place-items-center rounded-sm bg-accent text-[10px] font-bold text-white">
          F
        </div>
        <span className="text-fg-muted">Thumbnail Studio</span>
        <span className="text-fg-faint">-</span>
        <span className="font-normal text-fg-subtle">
          {project?.name ?? "untitled"} - 1280x720
        </span>
        <div className="flex-1" />
        <button
          type="button"
          onClick={() => setCurrentView("editor")}
          className="grid size-6 place-items-center rounded-sm text-fg-muted hover:bg-panel-3 hover:text-fg-default"
          title="Close"
        >
          <X className="size-3.5" />
        </button>
      </header>

      <div className="grid min-h-0 flex-1 grid-cols-[260px_1fr_280px]">
        <div className="flex min-h-0 flex-col border-r border-hairline bg-panel">
          <div className="flex h-7 shrink-0 items-center gap-1.5 border-b border-hairline px-2.5">
            <Film className="size-3 text-fg-muted" />
            <span className="text-[11px] font-medium">Source Frame</span>
          </div>
          <div className="border-b border-hairline px-2.5 py-1.5">
            <div className="flex h-6 items-center gap-1.5 rounded-sm border border-hairline bg-input px-2">
              <Search className="size-3 text-fg-muted" />
              <input
                placeholder="From timeline..."
                className="h-5 w-full bg-transparent text-[10.5px] outline-none placeholder:text-fg-faint"
              />
            </div>
          </div>
          <div className="nle-scroll flex min-h-0 flex-1 flex-col gap-1 p-2.5">
            <SectionHead>Chapters</SectionHead>
            {SOURCE_FRAMES.map((frame) => {
              const isActive = frame.id === activeFrame;
              return (
                <button
                  key={frame.id}
                  type="button"
                  onClick={() => setActiveFrame(frame.id)}
                  className="flex cursor-pointer items-center gap-1.5 rounded-sm p-1 text-left"
                  style={{
                    background: isActive ? "var(--accent-soft)" : "var(--bg-panel-2)",
                    border: `1px solid ${isActive ? "var(--accent)" : "var(--hairline)"}`,
                  }}
                >
                  <ClipThumb
                    palette={frame.palette}
                    count={1}
                    style={{ width: 48, height: 27, flexShrink: 0 }}
                  />
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-[10.5px] font-medium text-fg-default">
                      {frame.label}
                    </div>
                    <div className="font-mono text-[9px] text-fg-muted">
                      {fmtSec(frame.time)}
                    </div>
                  </div>
                </button>
              );
            })}
            <SectionHead className="pt-2">Upload</SectionHead>
            <button
              type="button"
              className="flex flex-col items-center gap-1 rounded-sm border-[1.5px] border-dashed border-border-strong p-4 text-[10.5px] text-fg-muted"
            >
              <Upload className="size-3.5" />
              Drop image
            </button>
          </div>
        </div>

        <div className="nle-scroll min-h-0 p-4">
          <div className="mb-3.5 flex items-center gap-2">
            <div>
              <div className="text-[14px] font-semibold">6 thumbnail variants</div>
              <div className="text-[10.5px] text-fg-muted">
                Imagen - generated by Gemini
              </div>
            </div>
            <div className="flex-1" />
            <button
              type="button"
              onClick={() => void generateAll()}
              disabled={bulkBusy}
              className="inline-flex h-6 items-center gap-1 rounded-sm border border-hairline bg-panel-2 px-2 text-[11px] hover:bg-panel-3 disabled:opacity-60"
            >
              {bulkBusy ? (
                <Loader2 className="size-3 animate-spin" />
              ) : (
                <RefreshCw className="size-3" />
              )}
              Regenerate all
            </button>
            <button
              type="button"
              onClick={() => void generateAll()}
              disabled={bulkBusy}
              className="inline-flex h-6 items-center gap-1 rounded-sm bg-accent px-2 text-[11px] font-medium text-white hover:bg-accent-hover disabled:opacity-60"
            >
              <Sparkles className="size-3" />
              Generate 6 more
            </button>
          </div>

          {error && (
            <div className="mb-3 rounded-sm border border-danger bg-danger/10 px-3 py-2 font-mono text-[10px] text-danger">
              generation failed: {error}
            </div>
          )}

          <div className="grid grid-cols-3 gap-3">
            {variants.map((v, i) => (
              <ThumbnailVariant
                key={i}
                variant={v}
                active={i === activeIdx}
                onClick={() => setActiveIdx(i)}
                onRegenerate={() => void generateOne(i)}
              />
            ))}
          </div>

          <div className="mt-4 flex items-center gap-2.5 border border-hairline bg-panel p-3">
            <Zap className="size-3.5 text-success" />
            <div className="flex-1">
              <div className="text-[11.5px] font-medium">Predicted CTR - 8.4%</div>
              <div className="text-[10px] text-fg-muted">
                Top performer based on similar channels.{" "}
                <span className="text-accent">Variant 3 ranks highest</span>.
              </div>
            </div>
            <button
              type="button"
              className="inline-flex h-6 items-center gap-1 rounded-sm border border-hairline bg-panel-2 px-2 text-[11px] hover:bg-panel-3"
            >
              A/B test top 3
            </button>
          </div>
        </div>

        <div className="flex min-h-0 flex-col border-l border-hairline bg-panel">
          <div className="flex h-7 shrink-0 items-center gap-1.5 border-b border-hairline px-2.5">
            <Settings className="size-3 text-fg-muted" />
            <span className="text-[11px] font-medium">Style and composition</span>
          </div>
          <div className="nle-scroll flex min-h-0 flex-1 flex-col gap-2.5 p-3">
            <div>
              <SectionHead className="pb-1">Preset</SectionHead>
              <div className="grid grid-cols-2 gap-[3px]">
                {STYLE_PRESETS.map((s) => {
                  const isActive = s === stylePreset;
                  return (
                    <button
                      key={s}
                      type="button"
                      onClick={() => setStylePreset(s)}
                      className="rounded-sm px-2 py-1.5 text-[10.5px]"
                      style={{
                        background: isActive ? "var(--accent-soft)" : "var(--bg-panel-2)",
                        color: isActive ? "var(--accent)" : "var(--fg-default)",
                        border: `1px solid ${isActive ? "var(--accent)" : "var(--hairline)"}`,
                      }}
                    >
                      {s}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <SectionHead className="pb-1">Hook text</SectionHead>
              <input
                value={hookText}
                onChange={(e) => setHookText(e.target.value.toUpperCase())}
                className="w-full border border-hairline bg-input px-2 py-1.5 text-[11.5px] font-bold uppercase text-fg-strong outline-none"
              />
              <div className="mt-1 flex gap-[3px]">
                <Chip
                  onClick={() =>
                    setHookText((t) => (t.length > 8 ? t.slice(0, 8) : t))
                  }
                >
                  Make shorter
                </Chip>
                <Chip onClick={() => setHookText((t) => t + " !!")}>More dramatic</Chip>
                <Chip onClick={() => setHookText((t) => t + " ?")}>Question</Chip>
              </div>
            </div>

            <div>
              <SectionHead className="pb-1">Composition</SectionHead>
              <Row label="Subject">
                <span className="text-[11px]">Center-left</span>
              </Row>
              <Row label="Face zoom">
                <span className="font-mono text-[11px]">1.4x</span>
              </Row>
              <Row label="Eye direction">
                <span className="text-[11px]">Camera</span>
              </Row>
              <Row label="Reaction">
                <span className="text-[11px]">shocked</span>
              </Row>
            </div>

            <div>
              <SectionHead className="pb-1">Highlight</SectionHead>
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
              <Row label="Outline">
                <Switch on={outline} onChange={setOutline} size="sm" />
              </Row>
              <Row label="Drop shadow">
                <Switch on={dropShadow} onChange={setDropShadow} size="sm" />
              </Row>
            </div>

            <div>
              <SectionHead className="pb-1">Channel branding</SectionHead>
              <Row label="Logo overlay">
                <Switch on={logoOverlay} onChange={setLogoOverlay} size="sm" />
              </Row>
              <Row label="Subscriber count">
                <Switch on={subscriberCount} onChange={setSubscriberCount} size="sm" />
              </Row>
            </div>

            <button
              type="button"
              className="mt-1.5 inline-flex h-9 items-center justify-center gap-1.5 rounded-sm bg-accent px-3 text-[12px] font-medium text-white hover:bg-accent-hover"
            >
              <Download className="size-3" />
              Export selected - PNG
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function ThumbnailVariant({
  variant,
  active,
  onClick,
  onRegenerate,
}: {
  variant: Variant;
  active: boolean;
  onClick: () => void;
  onRegenerate: () => void;
}) {
  return (
    <div
      onClick={onClick}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") onClick();
      }}
      className="relative cursor-pointer p-0.5"
      style={{
        border: `2px solid ${active ? "var(--accent)" : "transparent"}`,
      }}
    >
      <div className="relative overflow-hidden" style={{ aspectRatio: "16 / 9" }}>
        {variant.generating ? (
          <div
            className="grid h-full w-full place-items-center"
            style={{
              background: "linear-gradient(90deg, #28203a, #4a3070, #28203a)",
              backgroundSize: "200% 100%",
              animation: "nle-shimmer 1.6s linear infinite",
              border: "1px solid var(--gen)",
              color: "#fff",
            }}
          >
            <Sparkles className="size-5" />
          </div>
        ) : variant.signedUrl ? (
          <img
            src={variant.signedUrl}
            alt={variant.text}
            className="h-full w-full"
            style={{ objectFit: "cover" }}
          />
        ) : (
          <>
            <ClipThumb
              palette={variant.paletteIdx}
              count={1}
              style={{ width: "100%", height: "100%" }}
            />
            <div
              className="pointer-events-none absolute inset-0"
              style={{
                background:
                  "radial-gradient(ellipse at 40% 50%, transparent 25%, rgba(0,0,0,0.65) 100%)",
              }}
            />
            <div
              className="absolute rounded-full"
              style={{
                right: "12%",
                top: "20%",
                width: "32%",
                aspectRatio: 1,
                background:
                  "radial-gradient(circle, rgba(0,0,0,0.45) 30%, transparent 70%)",
              }}
            />
            <div
              className="absolute font-mono text-[24px] font-bold"
              style={{
                right: "14%",
                top: "24%",
                filter: "drop-shadow(0 2px 6px rgba(0,0,0,0.8))",
                color: "#fff",
              }}
            >
              {variant.emo}
            </div>
            <div className="absolute" style={{ left: "6%", bottom: "14%", maxWidth: "60%" }}>
              <div
                className="inline-block"
                style={{
                  background: variant.highlight,
                  color: "#000",
                  padding: "3px 8px",
                  fontFamily: "Inter",
                  fontSize: 18,
                  fontWeight: 900,
                  letterSpacing: "-0.01em",
                  textTransform: "uppercase",
                  transform: "rotate(-1.5deg)",
                  lineHeight: 1.1,
                  boxShadow: "0 2px 0 rgba(0,0,0,0.5)",
                }}
              >
                {variant.text}
              </div>
            </div>
          </>
        )}
        <div
          className="absolute top-1.5 left-1.5 flex items-center gap-1 rounded-sm px-1.5 py-0.5 font-mono text-[9.5px] text-white"
          style={{ background: "rgba(0,0,0,0.7)" }}
        >
          <span className="size-[5px] rounded-full bg-success" />
          {Math.round(variant.ctr * 10) / 10} CTR%
        </div>
      </div>
      <div className="mt-1 flex items-center gap-1 text-[10.5px]">
        <span className="flex-1 font-mono text-fg-muted">{variant.frame}</span>
        {active && (
          <span
            className="rounded-sm px-1.5 py-0.5 text-[9px]"
            style={{ background: "var(--accent-soft)", color: "var(--accent)" }}
          >
            selected
          </span>
        )}
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onRegenerate();
          }}
          className="grid size-5 place-items-center rounded-sm text-fg-muted hover:bg-panel-3 hover:text-fg-default"
        >
          <RefreshCw className="size-3" />
        </button>
      </div>
    </div>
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
