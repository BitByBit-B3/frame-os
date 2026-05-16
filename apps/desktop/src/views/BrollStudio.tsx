import { useCallback, useState } from "react";
import {
  X,
  Sparkles,
  Plus,
  RefreshCw,
  Play,
  Loader2,
} from "lucide-react";
import { ClipThumb } from "@/components/atoms/ClipThumb";
import { apiClient } from "@/lib/api";
import { useEditorStore } from "@/stores/editor-store";

interface VariantState {
  id: string;
  label: string;
  paletteIdx: number;
  generating: boolean;
  pct?: number;
  signedUrl?: string;
}

const VARIANT_SLOTS: ReadonlyArray<Omit<VariantState, "generating">> = [
  { id: "slot-1", label: "cinematic-desk-01", paletteIdx: 0 },
  { id: "slot-2", label: "cinematic-desk-02", paletteIdx: 4 },
  { id: "slot-3", label: "cinematic-desk-03", paletteIdx: 11 },
  { id: "slot-4", label: "cinematic-desk-04", paletteIdx: 9 },
];

const SUGGESTED_PROMPTS: ReadonlyArray<string> = [
  "Cozy reading nook, golden hour",
  "Wide shot of city at night",
  "Close-up of hands typing on keyboard",
  "Drone shot of coastline at dawn",
  "Steam rising from a coffee cup",
];

export function BrollStudio() {
  const setCurrentView = useEditorStore((s) => s.setCurrentView);
  const project = useEditorStore((s) => s.project);
  const [prompt, setPrompt] = useState(
    "cinematic shot of a laptop on a desk, soft window light, shallow depth of field, warm tones",
  );
  const [selected, setSelected] = useState<string>(VARIANT_SLOTS[0]?.id ?? "");
  const [variants, setVariants] = useState<VariantState[]>(
    VARIANT_SLOTS.map((v) => ({ ...v, generating: false })),
  );
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const generateOne = useCallback(
    async (index: number) => {
      const slot = VARIANT_SLOTS[index];
      if (!slot) return;
      setVariants((curr) =>
        curr.map((v, i) =>
          i === index ? { ...v, generating: true, pct: 10 } : v,
        ),
      );
      try {
        const response = await apiClient.generateVideo({
          prompt,
          duration_seconds: 8,
          project_id: project?.id,
        });
        setVariants((curr) =>
          curr.map((v, i) =>
            i === index
              ? {
                  ...v,
                  generating: false,
                  signedUrl: response.signed_url,
                  pct: 100,
                }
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
    [prompt, project?.id],
  );

  async function generateAll() {
    setError(null);
    setBusy(true);
    await Promise.all(VARIANT_SLOTS.map((_, i) => generateOne(i)));
    setBusy(false);
  }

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
              className="w-full resize-none border border-hairline bg-input px-2.5 py-2 font-mono text-[11px] leading-relaxed text-fg-strong outline-none"
            />

            <div>
              <SectionHead className="pb-1">Reference</SectionHead>
              <div className="flex items-center gap-1.5 border border-hairline bg-panel-2 p-1.5">
                <ClipThumb palette={4} count={1} style={{ width: 60, height: 34 }} />
                <div className="min-w-0 flex-1">
                  <div className="truncate font-mono text-[10.5px] font-medium">
                    b-roll-studio.mp4
                  </div>
                  <div className="text-[9px] text-fg-muted">style match</div>
                </div>
                <button
                  type="button"
                  className="grid size-5 place-items-center rounded-sm text-fg-muted hover:bg-panel-3 hover:text-fg-default"
                >
                  <X className="size-3" />
                </button>
              </div>
            </div>

            <div>
              <SectionHead className="pb-1">Settings</SectionHead>
              <Row label="Duration"><span className="font-mono text-[11px]">8s</span></Row>
              <Row label="Aspect"><span className="text-[11px]">16:9</span></Row>
              <Row label="Motion"><span className="text-[11px]">Subtle</span></Row>
              <Row label="Mood"><span className="text-[11px]">Warm cinematic</span></Row>
              <Row label="Camera"><span className="text-[11px]">Dolly in</span></Row>
              <Row label="Variants"><span className="font-mono text-[11px]">4</span></Row>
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
              onClick={() => void generateAll()}
              disabled={busy}
              className="mt-1 inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-sm bg-accent px-3 text-[12px] font-medium text-white hover:bg-accent-hover disabled:opacity-60"
            >
              {busy ? (
                <Loader2 className="size-3.5 animate-spin" />
              ) : (
                <Sparkles className="size-3.5" />
              )}
              Generate 4 variants - ~75s
            </button>
            <div className="text-center text-[9.5px] text-fg-muted">
              Cost: ~$0.40 - 4/50 this month
            </div>
          </div>
        </div>

        <div className="nle-scroll min-h-0 p-4">
          <div className="mb-3.5 flex items-center gap-2">
            <div>
              <div className="text-[14px] font-semibold">Generated - 4 of 4</div>
              <div className="text-[10.5px] text-fg-muted">
                Pick a variant to place on V2 at the playhead
              </div>
            </div>
            <div className="flex-1" />
            <button
              type="button"
              className="inline-flex h-6 items-center gap-1 rounded-sm border border-hairline bg-panel-2 px-2 text-[11px] hover:bg-panel-3"
            >
              Place all
            </button>
            <button
              type="button"
              className="inline-flex h-6 items-center gap-1 rounded-sm bg-accent px-2 text-[11px] font-medium text-white hover:bg-accent-hover"
            >
              Place selected
            </button>
          </div>

          {error && (
            <div className="mb-3 rounded-sm border border-danger bg-danger/10 px-3 py-2 font-mono text-[10px] text-danger">
              generation failed: {error}
            </div>
          )}

          <div className="grid grid-cols-2 gap-3">
            {variants.map((v, i) => (
              <BrollVariant
                key={v.id}
                variant={v}
                selected={selected === v.id}
                onSelect={() => setSelected(v.id)}
                onRegenerate={() => void generateOne(i)}
              />
            ))}
          </div>

          <div className="mt-4">
            <SectionHead className="pb-1.5">Pending in queue - 0</SectionHead>
            <div
              className="rounded-sm border border-dashed border-hairline bg-panel p-3.5 text-center text-[11px] text-fg-muted"
            >
              No jobs queued. Generate to start one.
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function BrollVariant({
  variant,
  selected,
  onSelect,
  onRegenerate,
}: {
  variant: VariantState;
  selected: boolean;
  onSelect: () => void;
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
        ) : (
          <>
            <ClipThumb palette={variant.paletteIdx} count={3} style={{ aspectRatio: "16 / 9" }} />
            <div className="absolute right-1.5 top-1.5 flex gap-1">
              <button
                type="button"
                className="grid size-5 place-items-center rounded-sm text-white"
                style={{ background: "rgba(0,0,0,0.6)" }}
              >
                <Play className="size-3" fill="currentColor" />
              </button>
            </div>
            <div
              className="absolute bottom-1 left-1.5 px-1.5 font-mono text-[9px]"
              style={{
                color: "rgba(255,255,255,0.85)",
                background: "rgba(0,0,0,0.5)",
              }}
            >
              0:08
            </div>
          </>
        )}
      </div>
      <div className="mt-1 flex items-center gap-1 text-[10.5px]">
        <span className="flex-1 font-mono text-fg-muted">{variant.label}</span>
        {!variant.generating && (
          <>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onSelect();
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
