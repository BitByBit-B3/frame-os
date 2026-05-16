import { useCallback, useState } from "react";
import {
  X,
  Sparkles,
  Plus,
  RefreshCw,
  Loader2,
  Film,
} from "lucide-react";
import { apiClient, type GenerateVideoResponse } from "@/lib/api";
import { useEditorStore, type Asset } from "@/stores/editor-store";

const DEFAULT_VARIANT_COUNT = 4;

const SUGGESTED_PROMPTS: ReadonlyArray<string> = [
  "Cozy reading nook, golden hour",
  "Wide shot of city at night",
  "Close-up of hands typing on keyboard",
  "Drone shot of coastline at dawn",
  "Steam rising from a coffee cup",
];

interface VariantState {
  key: string;
  generating: boolean;
  pct?: number;
  signedUrl?: string;
  assetId?: string;
  filename?: string;
  durationSeconds?: number | null;
  error?: string;
}

function generatedVideoToAsset(res: GenerateVideoResponse, indexLabel: string): Asset {
  return {
    id: res.asset_id,
    filename: res.filename ?? `gen-vid-${indexLabel}.mp4`,
    sizeBytes: 0,
    signedUrl: res.signed_url,
    geminiFileName: null,
    durationSeconds: res.duration_seconds ?? 8,
    contentType: res.content_type ?? "video/mp4",
    kind: "video",
    status: "ready",
    pipeline: {
      upload: "ok",
      transcript: "ok",
      frames: "ok",
      timeline: "ok",
    },
    origin: "generated",
    generatedBy: "veo",
  };
}

export function BrollStudio() {
  const setCurrentView = useEditorStore((s) => s.setCurrentView);
  const project = useEditorStore((s) => s.project);
  const addAsset = useEditorStore((s) => s.addAsset);
  const addClip = useEditorStore((s) => s.addClip);
  const addImageStill = useEditorStore((s) => s.addImageStill);
  const timeline = useEditorStore((s) => s.timeline);
  const playhead = useEditorStore((s) => s.playhead);
  const [prompt, setPrompt] = useState("");
  const [variants, setVariants] = useState<VariantState[]>([]);
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const generateOne = useCallback(
    async (index: number) => {
      if (!prompt.trim()) return;
      setVariants((curr) => {
        const next = curr.slice();
        const existing = next[index];
        next[index] = existing
          ? { ...existing, generating: true, pct: 10, error: undefined }
          : { key: crypto.randomUUID(), generating: true, pct: 10 };
        return next;
      });
      try {
        const response = await apiClient.generateVideo({
          prompt,
          duration_seconds: 8,
          project_id: project?.id,
        });
        const indexLabel = `${index}-${Date.now()}`;
        addAsset(generatedVideoToAsset(response, indexLabel));
        setVariants((curr) => {
          const next = curr.slice();
          const prev = next[index];
          next[index] = {
            key: prev?.key ?? crypto.randomUUID(),
            generating: false,
            pct: 100,
            signedUrl: response.signed_url,
            assetId: response.asset_id,
            filename: response.filename ?? `gen-vid-${indexLabel}.mp4`,
            durationSeconds: response.duration_seconds ?? 8,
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
    [addAsset, project?.id, prompt],
  );

  async function generateBatch() {
    if (!prompt.trim()) {
      setError("Write a prompt first.");
      return;
    }
    setError(null);
    setBusy(true);
    const count = Math.max(variants.length, DEFAULT_VARIANT_COUNT);
    setVariants((curr) => {
      const next: VariantState[] = [];
      for (let i = 0; i < count; i += 1) {
        const existing = curr[i];
        next[i] = existing
          ? { ...existing, generating: true, pct: 10, error: undefined }
          : { key: crypto.randomUUID(), generating: true, pct: 10 };
      }
      return next;
    });
    await Promise.all(Array.from({ length: count }).map((_, i) => generateOne(i)));
    setBusy(false);
  }

  function placeVariant(variant: VariantState) {
    if (!variant.signedUrl) {
      setError("This variant hasn't generated yet.");
      return;
    }
    const duration = variant.durationSeconds ?? 8;
    if (timeline) {
      addClip(
        {
          id: `gen-clip-${variant.key}-${Date.now()}`,
          source: variant.signedUrl,
          in: 0,
          out: duration,
          start: playhead,
          transform: {},
        },
        1,
      );
    } else {
      addImageStill({
        id: `gen-still-${variant.key}-${Date.now()}`,
        source: variant.signedUrl,
        start: playhead,
        duration,
        transform: {},
      });
    }
    setCurrentView("editor");
  }

  function placeAll() {
    const ready = variants.filter((v) => !!v.signedUrl);
    if (ready.length === 0) {
      setError("Generate at least one variant first.");
      return;
    }
    let cursor = playhead;
    for (const variant of ready) {
      const dur = variant.durationSeconds ?? 8;
      if (timeline) {
        addClip(
          {
            id: `gen-clip-${variant.key}-${Date.now()}-${cursor.toFixed(2)}`,
            source: variant.signedUrl ?? "",
            in: 0,
            out: dur,
            start: cursor,
            transform: {},
          },
          1,
        );
      } else {
        addImageStill({
          id: `gen-still-${variant.key}-${Date.now()}-${cursor.toFixed(2)}`,
          source: variant.signedUrl ?? "",
          start: cursor,
          duration: dur,
          transform: {},
        });
      }
      cursor += dur;
    }
    setCurrentView("editor");
  }

  const generatedCount = variants.filter((v) => v.signedUrl).length;
  const inFlightCount = variants.filter((v) => v.generating).length;

  return (
    <div className="flex h-screen w-screen flex-col bg-canvas text-fg-default">
      <header className="flex h-9 shrink-0 items-center gap-3 border-b border-hairline bg-toolbar px-3 text-[11px]">
        <div className="grid size-[18px] place-items-center rounded-sm bg-accent text-[10px] font-bold text-white">
          F
        </div>
        <span className="text-fg-muted">B-roll Studio</span>
        <span className="text-fg-faint">-</span>
        <span className="font-normal text-fg-subtle">Veo - 8-sec clips</span>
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

      <div className="grid min-h-0 flex-1 grid-cols-[300px_1fr]">
        <div className="flex min-h-0 flex-col border-r border-hairline bg-panel">
          <div className="flex h-7 shrink-0 items-center gap-1.5 border-b border-hairline px-2.5">
            <Sparkles className="size-3 text-accent" />
            <span className="text-[11px] font-medium">Prompt</span>
          </div>
          <div className="nle-scroll flex min-h-0 flex-1 flex-col gap-2.5 p-3">
            <textarea
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              rows={4}
              placeholder="describe the b-roll shot..."
              className="w-full resize-none border border-hairline bg-input px-2.5 py-2 font-mono text-[11px] leading-relaxed text-fg-strong outline-none placeholder:text-fg-faint"
            />

            <div>
              <SectionHead className="pb-1">Settings</SectionHead>
              <Row label="Duration"><span className="font-mono text-[11px]">8s</span></Row>
              <Row label="Aspect"><span className="text-[11px]">16:9</span></Row>
              <Row label="Variants"><span className="font-mono text-[11px]">{DEFAULT_VARIANT_COUNT}</span></Row>
            </div>

            <div>
              <SectionHead className="pb-1">Suggested prompts</SectionHead>
              <div className="flex flex-col gap-[3px]">
                {SUGGESTED_PROMPTS.map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => setPrompt(p)}
                    className="rounded-sm border border-hairline bg-panel-2 px-2 py-1.5 text-left font-mono text-[10.5px] text-fg-default hover:bg-panel-3"
                  >
                    {p}
                  </button>
                ))}
              </div>
            </div>

            <button
              type="button"
              onClick={() => void generateBatch()}
              disabled={busy || !prompt.trim()}
              className="mt-1 inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-sm bg-accent px-3 text-[12px] font-medium text-white hover:bg-accent-hover disabled:opacity-50"
            >
              {busy ? (
                <Loader2 className="size-3.5 animate-spin" />
              ) : (
                <Sparkles className="size-3.5" />
              )}
              Generate {DEFAULT_VARIANT_COUNT} variants
            </button>
          </div>
        </div>

        <div className="nle-scroll min-h-0 p-4">
          <div className="mb-3.5 flex items-center gap-2">
            <div>
              <div className="text-[14px] font-semibold">
                {variants.length === 0
                  ? "B-roll Studio"
                  : `Generated - ${generatedCount} of ${variants.length}`}
              </div>
              <div className="text-[10.5px] text-fg-muted">
                Pick a variant to place on V2 at the playhead
              </div>
            </div>
            <div className="flex-1" />
            <button
              type="button"
              onClick={placeAll}
              disabled={generatedCount === 0}
              className="inline-flex h-6 items-center gap-1 rounded-sm border border-hairline bg-panel-2 px-2 text-[11px] hover:bg-panel-3 disabled:opacity-50"
            >
              Place all
            </button>
            <button
              type="button"
              onClick={() => {
                if (selectedIdx == null) return;
                const target = variants[selectedIdx];
                if (target) placeVariant(target);
              }}
              disabled={selectedIdx == null || !variants[selectedIdx]?.signedUrl}
              className="inline-flex h-6 items-center gap-1 rounded-sm bg-accent px-2 text-[11px] font-medium text-white hover:bg-accent-hover disabled:opacity-50"
            >
              Place selected
            </button>
          </div>

          {error && (
            <div className="mb-3 rounded-sm border border-danger bg-danger/10 px-3 py-2 font-mono text-[10px] text-danger">
              {error}
            </div>
          )}

          {variants.length === 0 ? (
            <EmptyBroll />
          ) : (
            <div className="grid grid-cols-2 gap-3">
              {variants.map((v, i) => (
                <BrollVariant
                  key={v.key}
                  variant={v}
                  selected={selectedIdx === i}
                  onSelect={() => setSelectedIdx(i)}
                  onPlace={() => placeVariant(v)}
                  onRegenerate={() => void generateOne(i)}
                />
              ))}
            </div>
          )}

          <div className="mt-4">
            <SectionHead className="pb-1.5">Pending in queue - {inFlightCount}</SectionHead>
            <div className="rounded-sm border border-dashed border-hairline bg-panel p-3.5 text-center text-[11px] text-fg-muted">
              {inFlightCount === 0
                ? "No jobs queued. Generate to start one."
                : `${inFlightCount} variants in progress...`}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function EmptyBroll() {
  return (
    <div className="grid place-items-center rounded-sm border border-dashed border-hairline bg-panel p-12 text-center">
      <div className="flex flex-col items-center gap-2">
        <Film className="size-8 text-fg-faint" />
        <div className="text-[12px] font-medium text-fg-muted">No variants yet</div>
        <div className="text-[10.5px] text-fg-subtle">
          Write a prompt, then click Generate
        </div>
      </div>
    </div>
  );
}

function BrollVariant({
  variant,
  selected,
  onSelect,
  onPlace,
  onRegenerate,
}: {
  variant: VariantState;
  selected: boolean;
  onSelect: () => void;
  onPlace: () => void;
  onRegenerate: () => void;
}) {
  return (
    <div
      onClick={onSelect}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") onSelect();
      }}
      className="cursor-pointer p-0.5"
      style={{
        border: `2px solid ${selected ? "var(--accent)" : "transparent"}`,
      }}
    >
      <div className="relative" style={{ aspectRatio: "16 / 9" }}>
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
            <Sparkles className="size-6" />
            <div
              className="absolute bottom-0 left-0 right-0 px-2 py-1 font-mono text-[10px] text-white"
              style={{ background: "rgba(0,0,0,0.5)" }}
            >
              generating - {variant.pct ?? 0}%
            </div>
          </div>
        ) : variant.signedUrl ? (
          <video
            src={variant.signedUrl}
            className="h-full w-full bg-black"
            style={{ objectFit: "cover" }}
            controls
          />
        ) : variant.error ? (
          <div className="grid h-full w-full place-items-center bg-danger/15 p-2 text-center font-mono text-[9.5px] text-danger">
            {variant.error}
          </div>
        ) : (
          <div className="grid h-full w-full place-items-center bg-panel-2 text-fg-faint">
            <Film className="size-6" />
          </div>
        )}
      </div>
      <div className="mt-1 flex items-center gap-1 text-[10.5px]">
        <span className="flex-1 truncate font-mono text-fg-muted">
          {variant.filename ?? variant.assetId ?? "pending"}
        </span>
        {!variant.generating && variant.signedUrl && (
          <>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onPlace();
              }}
              className="inline-flex h-[18px] items-center gap-1 rounded-sm border border-hairline bg-panel-2 px-1.5 text-[10px] hover:bg-panel-3"
            >
              <Plus className="size-2.5" />
              Place
            </button>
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
          </>
        )}
        {!variant.generating && !variant.signedUrl && (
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
        )}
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
