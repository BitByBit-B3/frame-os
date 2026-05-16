import { useCallback, useMemo, useState } from "react";
import {
  X,
  Search,
  Film,
  Upload,
  RefreshCw,
  Sparkles,
  Settings,
  Download,
  Loader2,
  Image as ImageIcon,
} from "lucide-react";
import { Chip } from "@/components/atoms/Chip";
import { Swatch } from "@/components/atoms/Swatch";
import { Switch } from "@/components/atoms/Switch";
import { apiClient, type GenerateImageResponse } from "@/lib/api";
import { useEditorStore, type Asset } from "@/stores/editor-store";

const HIGHLIGHT_COLORS = ["#ffd60a", "#22c55e", "#ef4444", "#a878ff", "#ffffff"] as const;
const STYLE_PRESETS = ["MrBeast", "Veritasium", "Mr.Money", "Minimal"] as const;
const DEFAULT_VARIANT_COUNT = 6;

interface VariantState {
  key: string;
  generating: boolean;
  assetId?: string;
  signedUrl?: string;
  filename?: string;
  error?: string;
}

function fmtSec(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m}:${s.toString().padStart(2, "0")}`;
}

interface ChapterMarker {
  id: string;
  label: string;
  time: number;
}

function buildChapters(
  timeline: ReturnType<typeof useEditorStore.getState>["timeline"],
): ChapterMarker[] {
  if (!timeline) return [];
  const markers = timeline.metadata.markers ?? [];
  return markers.slice(0, 10).map((m, i) => ({
    id: `marker-${i}`,
    label: m.name,
    time: m.frame,
  }));
}

function generatedImageToAsset(res: GenerateImageResponse, filenameSuffix: string): Asset {
  return {
    id: res.asset_id,
    filename: res.filename ?? `gen-img-${filenameSuffix}.png`,
    sizeBytes: 0,
    signedUrl: res.signed_url,
    geminiFileName: null,
    durationSeconds: res.duration_seconds ?? null,
    contentType: res.content_type ?? "image/png",
    kind: "image",
    status: "ready",
    pipeline: {
      upload: "ok",
      transcript: "ok",
      frames: "ok",
      timeline: "ok",
    },
    origin: "generated",
    generatedBy: "imagen",
  };
}

export function ThumbnailStudio() {
  const setCurrentView = useEditorStore((s) => s.setCurrentView);
  const project = useEditorStore((s) => s.project);
  const timeline = useEditorStore((s) => s.timeline);
  const addAsset = useEditorStore((s) => s.addAsset);

  const chapters = useMemo(() => buildChapters(timeline), [timeline]);

  const [stylePreset, setStylePreset] = useState<string>(STYLE_PRESETS[0]);
  const [hookText, setHookText] = useState("");
  const [highlight, setHighlight] = useState<string>("#ffd60a");
  const [outline, setOutline] = useState(true);
  const [dropShadow, setDropShadow] = useState(true);
  const [logoOverlay, setLogoOverlay] = useState(true);
  const [subscriberCount, setSubscriberCount] = useState(false);
  const [activeChapter, setActiveChapter] = useState<string>(chapters[0]?.id ?? "");
  const [variants, setVariants] = useState<VariantState[]>([]);
  const [activeIdx, setActiveIdx] = useState<number | null>(null);
  const [bulkBusy, setBulkBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const generateOne = useCallback(
    async (index: number) => {
      const chapterLabel = chapters.find((c) => c.id === activeChapter)?.label ?? "key moment";
      const prompt = hookText.trim()
        ? `${stylePreset} style YouTube thumbnail with hook "${hookText.trim()}", ${chapterLabel}, dramatic lighting, ${highlight} highlight color`
        : `${stylePreset} style YouTube thumbnail of ${chapterLabel}, dramatic lighting`;
      setVariants((curr) => {
        const next = curr.slice();
        const slot: VariantState = next[index] ?? {
          key: crypto.randomUUID(),
          generating: true,
        };
        next[index] = { ...slot, generating: true, error: undefined };
        return next;
      });
      try {
        const response = await apiClient.generateImage({
          prompt,
          width: 1280,
          height: 720,
          project_id: project?.id,
        });
        addAsset(generatedImageToAsset(response, `${index}-${Date.now()}`));
        setVariants((curr) => {
          const next = curr.slice();
          const prev = next[index];
          next[index] = {
            key: prev?.key ?? crypto.randomUUID(),
            generating: false,
            assetId: response.asset_id,
            signedUrl: response.signed_url,
            filename: response.filename ?? `gen-img-${index}.png`,
          };
          return next;
        });
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        setError(msg);
        setVariants((curr) => {
          const next = curr.slice();
          const slot = next[index];
          if (slot) next[index] = { ...slot, generating: false, error: msg };
          return next;
        });
      }
    },
    [activeChapter, addAsset, chapters, highlight, hookText, project?.id, stylePreset],
  );

  async function generateBatch() {
    setError(null);
    setBulkBusy(true);
    const baseCount = Math.max(variants.length, DEFAULT_VARIANT_COUNT);
    setVariants((curr) => {
      const next: VariantState[] = [];
      for (let i = 0; i < baseCount; i += 1) {
        const existing = curr[i];
        next[i] = existing
          ? { ...existing, generating: true, error: undefined }
          : { key: crypto.randomUUID(), generating: true };
      }
      return next;
    });
    await Promise.all(Array.from({ length: baseCount }).map((_, i) => generateOne(i)));
    setBulkBusy(false);
  }

  const exportTarget = activeIdx != null ? variants[activeIdx] : undefined;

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
            {chapters.length === 0 ? (
              <div className="rounded-sm border border-hairline bg-panel-2 px-2 py-3 text-center text-[10.5px] text-fg-muted">
                No chapter markers yet
              </div>
            ) : (
              chapters.map((chapter) => {
                const isActive = chapter.id === activeChapter;
                return (
                  <button
                    key={chapter.id}
                    type="button"
                    onClick={() => setActiveChapter(chapter.id)}
                    className="flex cursor-pointer items-center gap-1.5 rounded-sm p-1 text-left"
                    style={{
                      background: isActive ? "var(--accent-soft)" : "var(--bg-panel-2)",
                      border: `1px solid ${isActive ? "var(--accent)" : "var(--hairline)"}`,
                    }}
                  >
                    <div
                      className="grid h-7 w-12 place-items-center rounded-sm border border-hairline bg-panel-3 text-fg-muted"
                      style={{ flexShrink: 0 }}
                    >
                      <Film className="size-3" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-[10.5px] font-medium text-fg-default">
                        {chapter.label}
                      </div>
                      <div className="font-mono text-[9px] text-fg-muted">
                        {fmtSec(chapter.time)}
                      </div>
                    </div>
                  </button>
                );
              })
            )}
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
              <div className="text-[14px] font-semibold">
                {variants.length === 0
                  ? "Thumbnail Studio"
                  : `${variants.length} thumbnail variants`}
              </div>
              <div className="text-[10.5px] text-fg-muted">
                Imagen - generated by Gemini
              </div>
            </div>
            <div className="flex-1" />
            {variants.length > 0 && (
              <button
                type="button"
                onClick={() => void generateBatch()}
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
            )}
            <button
              type="button"
              onClick={() => void generateBatch()}
              disabled={bulkBusy}
              className="inline-flex h-6 items-center gap-1 rounded-sm bg-accent px-2 text-[11px] font-medium text-white hover:bg-accent-hover disabled:opacity-60"
            >
              <Sparkles className="size-3" />
              {variants.length === 0 ? "Generate 6 variants" : "Generate 6 more"}
            </button>
          </div>

          {error && (
            <div className="mb-3 rounded-sm border border-danger bg-danger/10 px-3 py-2 font-mono text-[10px] text-danger">
              generation failed: {error}
            </div>
          )}

          {variants.length === 0 ? (
            <EmptyVariants />
          ) : (
            <div className="grid grid-cols-3 gap-3">
              {variants.map((v, i) => (
                <ThumbnailVariant
                  key={v.key}
                  variant={v}
                  active={i === activeIdx}
                  onClick={() => setActiveIdx(i)}
                  onRegenerate={() => void generateOne(i)}
                />
              ))}
            </div>
          )}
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
                placeholder="optional"
                className="w-full border border-hairline bg-input px-2 py-1.5 text-[11.5px] font-bold uppercase text-fg-strong outline-none placeholder:font-normal placeholder:text-fg-faint"
              />
              <div className="mt-1 flex gap-[3px]">
                <Chip onClick={() => setHookText((t) => (t.length > 8 ? t.slice(0, 8) : t))}>
                  Make shorter
                </Chip>
                <Chip onClick={() => setHookText((t) => t + " !!")}>More dramatic</Chip>
                <Chip onClick={() => setHookText((t) => t + " ?")}>Question</Chip>
              </div>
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

            <a
              href={exportTarget?.signedUrl ?? undefined}
              download={exportTarget?.filename}
              aria-disabled={!exportTarget?.signedUrl}
              className="mt-1.5 inline-flex h-9 items-center justify-center gap-1.5 rounded-sm bg-accent px-3 text-[12px] font-medium text-white hover:bg-accent-hover aria-disabled:pointer-events-none aria-disabled:opacity-50"
            >
              <Download className="size-3" />
              Export selected - PNG
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}

function EmptyVariants() {
  return (
    <div className="grid place-items-center rounded-sm border border-dashed border-hairline bg-panel p-12 text-center">
      <div className="flex flex-col items-center gap-2">
        <ImageIcon className="size-8 text-fg-faint" />
        <div className="text-[12px] font-medium text-fg-muted">No variants yet</div>
        <div className="text-[10.5px] text-fg-subtle">
          Pick a style, optional hook text, then click Generate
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
  variant: VariantState;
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
            alt={variant.filename ?? variant.assetId ?? "variant"}
            className="h-full w-full"
            style={{ objectFit: "cover" }}
          />
        ) : variant.error ? (
          <div className="grid h-full w-full place-items-center bg-danger/15 p-2 text-center font-mono text-[9.5px] text-danger">
            {variant.error}
          </div>
        ) : (
          <div className="grid h-full w-full place-items-center bg-panel-2 text-fg-faint">
            <ImageIcon className="size-5" />
          </div>
        )}
      </div>
      <div className="mt-1 flex items-center gap-1 text-[10.5px]">
        <span className="flex-1 truncate font-mono text-fg-muted">
          {variant.filename ?? variant.assetId ?? "pending"}
        </span>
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
