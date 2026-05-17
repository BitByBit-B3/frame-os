import { useEffect, useState } from "react";
import { X, Loader2, Sparkles, Check, CircleAlert } from "lucide-react";
import { apiClient } from "@/lib/api";
import { useEditorStore, type Asset } from "@/stores/editor-store";
import type { BRollSlot, MusicSlot, Timeline } from "@/types/timeline";
import { cn } from "@/lib/utils";

export type GenerateKind = "broll" | "thumbnail" | "music" | "sfx";

export interface GenerateModalProps {
  open: boolean;
  kind: GenerateKind | null;
  onClose: () => void;
  onFlash?: (message: string, kind?: "info" | "error") => void;
}

const TITLES: Record<GenerateKind, string> = {
  broll: "Generate b-roll",
  thumbnail: "Thumbnail studio",
  music: "Generate music",
  sfx: "Generate SFX",
};

const SUBTITLES: Record<GenerateKind, string> = {
  broll: "Veo - cinematic clip placed on the b-roll track",
  thumbnail: "Imagen - 6 variants in a 16:9 / 9:16 / 1:1 grid",
  music: "Lyria - background track for the project",
  sfx: "Short sound effect dropped on the audio track",
};

type AspectChoice = "16:9" | "9:16" | "1:1";

const ASPECT_DIMENSIONS: Record<AspectChoice, { width: number; height: number }> = {
  "16:9": { width: 1280, height: 720 },
  "9:16": { width: 720, height: 1280 },
  "1:1": { width: 1024, height: 1024 },
};

const MOODS = ["calm", "upbeat", "cinematic", "lofi", "epic"] as const;
type Mood = (typeof MOODS)[number];

interface ThumbnailVariantState {
  key: string;
  loading: boolean;
  assetId?: string;
  signedUrl?: string;
  filename?: string;
  error?: string;
}

export function GenerateModal({
  open,
  kind,
  onClose,
  onFlash,
}: GenerateModalProps): React.JSX.Element | null {
  const [geminiAvailable, setGeminiAvailable] = useState<boolean | null>(null);

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    void apiClient
      .providers()
      .then((res) => {
        if (cancelled) return;
        const gemini = res.providers.find((p) => p.name === "gemini");
        setGeminiAvailable(gemini?.available ?? false);
      })
      .catch(() => {
        if (cancelled) return;
        setGeminiAvailable(false);
      });
    return () => {
      cancelled = true;
    };
  }, [open]);

  if (!open || !kind) return null;
  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-black/60">
      <ModalShell kind={kind} onClose={onClose}>
        {geminiAvailable === false && <GeminiUnavailableBanner />}
        <ModalBody kind={kind} onClose={onClose} onFlash={onFlash} />
      </ModalShell>
    </div>
  );
}

function GeminiUnavailableBanner() {
  return (
    <div className="mb-3 flex items-start gap-1.5 rounded-sm border border-warning/40 bg-[rgba(232,176,80,0.10)] px-2.5 py-2 text-[10.5px] text-warning">
      <CircleAlert className="mt-[1px] size-3 shrink-0" />
      <div className="flex flex-col gap-0.5">
        <span className="font-medium">Gemini key invalid or missing</span>
        <span className="text-[10px] text-fg-muted">
          Falling back to local audiocraft. First call downloads ~2GB of
          models and takes 1-3 minutes. Subsequent calls are fast.
        </span>
      </div>
    </div>
  );
}

interface ModalShellProps {
  kind: GenerateKind;
  onClose: () => void;
  children: React.ReactNode;
}

function ModalShell({ kind, onClose, children }: ModalShellProps) {
  const wide = kind === "thumbnail";
  return (
    <div
      className={cn(
        "rounded-md border border-hairline bg-panel p-5",
        wide ? "w-[640px]" : "w-[480px]",
      )}
    >
      <div className="mb-3 flex items-center gap-2">
        <Sparkles className="size-3 text-accent" />
        <div className="flex flex-col">
          <span className="text-[12px] font-semibold">{TITLES[kind]}</span>
          <span className="text-[10px] text-fg-subtle">{SUBTITLES[kind]}</span>
        </div>
        <div className="flex-1" />
        <button
          type="button"
          onClick={onClose}
          className="grid size-[22px] place-items-center rounded-sm text-fg-muted hover:bg-panel-3 hover:text-fg-strong"
          aria-label="close"
        >
          <X className="size-3" />
        </button>
      </div>
      {children}
    </div>
  );
}

interface FormProps {
  onClose: () => void;
  onFlash?: (message: string, kind?: "info" | "error") => void;
}

interface ModalBodyProps extends FormProps {
  kind: GenerateKind;
}

function ModalBody({ kind, onClose, onFlash }: ModalBodyProps) {
  if (kind === "broll") return <BRollForm onClose={onClose} onFlash={onFlash} />;
  if (kind === "thumbnail")
    return <ThumbnailForm onClose={onClose} onFlash={onFlash} />;
  if (kind === "music") return <MusicForm onClose={onClose} onFlash={onFlash} />;
  return <SfxForm onClose={onClose} onFlash={onFlash} />;
}

function BRollForm({ onClose, onFlash }: FormProps) {
  const [prompt, setPrompt] = useState("");
  const [duration, setDuration] = useState(8);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit() {
    const trimmed = prompt.trim();
    if (!trimmed) {
      setError("Write a prompt first");
      return;
    }
    setError(null);
    setBusy(true);
    const state = useEditorStore.getState();
    const projectId = state.project?.id;
    const playhead = state.playhead;
    const timeline = state.timeline;
    try {
      const response = await apiClient.generateVideo({
        prompt: trimmed,
        duration_seconds: duration,
        project_id: projectId,
      });
      const assetDuration = response.duration_seconds ?? duration;
      registerGeneratedAsset({
        id: response.asset_id,
        filename: response.filename ?? `${response.asset_id}.mp4`,
        signedUrl: response.signed_url,
        durationSeconds: assetDuration,
        contentType: response.content_type ?? "video/mp4",
        kind: "video",
        generatedBy: "veo",
      });
      const slot: BRollSlot = {
        id: crypto.randomUUID(),
        start: playhead,
        duration: assetDuration,
        source: response.asset_id,
        status: "ready",
      };
      addBRollSlot(timeline, slot);
      onFlash?.("B-roll added to timeline");
      onClose();
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      setError(msg);
      onFlash?.(msg, "error");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-col gap-3">
      <Field label="Prompt">
        <textarea
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          rows={3}
          placeholder="8-sec cinematic of city skyline at dusk"
          disabled={busy}
          className="w-full resize-none rounded-sm border border-hairline bg-input px-2.5 py-2 font-mono text-[11px] leading-relaxed text-fg-strong outline-none placeholder:text-fg-faint disabled:opacity-60"
        />
      </Field>
      <Field label={`Duration - ${duration}s`}>
        <input
          type="range"
          min={4}
          max={12}
          step={1}
          value={duration}
          onChange={(e) => setDuration(Number(e.target.value))}
          disabled={busy}
          className="w-full accent-accent"
        />
      </Field>
      {error && <ErrorRow message={error} />}
      <FooterRow
        busy={busy}
        primaryLabel={busy ? "Generating..." : "Generate"}
        onCancel={onClose}
        onPrimary={() => void submit()}
        primaryDisabled={busy || !prompt.trim()}
      />
    </div>
  );
}

function ThumbnailForm({ onClose, onFlash }: FormProps) {
  const [prompt, setPrompt] = useState("");
  const [aspect, setAspect] = useState<AspectChoice>("16:9");
  const [variants, setVariants] = useState<ThumbnailVariantState[]>([]);
  const [batchBusy, setBatchBusy] = useState(false);

  async function generateBatch() {
    const trimmed = prompt.trim();
    if (!trimmed) {
      onFlash?.("Write a prompt first", "error");
      return;
    }
    setBatchBusy(true);
    const initial: ThumbnailVariantState[] = Array.from({ length: 6 }, () => ({
      key: crypto.randomUUID(),
      loading: true,
    }));
    setVariants(initial);
    const projectId = useEditorStore.getState().project?.id;
    const { width, height } = ASPECT_DIMENSIONS[aspect];
    await Promise.all(
      initial.map(async (slot, idx) => {
        try {
          const response = await apiClient.generateImage({
            prompt: trimmed,
            width,
            height,
            project_id: projectId,
          });
          registerGeneratedAsset({
            id: response.asset_id,
            filename: response.filename ?? `${response.asset_id}.png`,
            signedUrl: response.signed_url,
            durationSeconds: null,
            contentType: response.content_type ?? "image/png",
            kind: "image",
            generatedBy: "imagen",
          });
          setVariants((curr) => {
            const next = curr.slice();
            const prev = next[idx];
            if (!prev) return curr;
            next[idx] = {
              key: prev.key,
              loading: false,
              assetId: response.asset_id,
              signedUrl: response.signed_url,
              filename: response.filename ?? `${response.asset_id}.png`,
            };
            return next;
          });
        } catch (err) {
          const msg = err instanceof Error ? err.message : String(err);
          onFlash?.(msg, "error");
          setVariants((curr) => {
            const next = curr.slice();
            const prev = next[idx];
            if (!prev) return curr;
            next[idx] = { key: prev.key, loading: false, error: msg };
            return next;
          });
        }
      }),
    );
    setBatchBusy(false);
  }

  function useVariant(variant: ThumbnailVariantState) {
    if (!variant.signedUrl) return;
    const state = useEditorStore.getState();
    const playhead = state.playhead;
    state.addImageStill({
      id: crypto.randomUUID(),
      source: variant.signedUrl,
      start: playhead,
      duration: 4,
      transform: {},
    });
    onFlash?.("Thumbnail added");
    onClose();
  }

  const tiles: ThumbnailVariantState[] =
    variants.length > 0
      ? variants
      : Array.from({ length: 6 }, (_, i) => ({
          key: `placeholder-${i}`,
          loading: false,
        }));

  return (
    <div className="flex flex-col gap-3">
      <Field label="Prompt">
        <textarea
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          rows={2}
          placeholder="Subject in focus, bold contrast, neon backdrop"
          disabled={batchBusy}
          className="w-full resize-none rounded-sm border border-hairline bg-input px-2.5 py-2 font-mono text-[11px] leading-relaxed text-fg-strong outline-none placeholder:text-fg-faint disabled:opacity-60"
        />
      </Field>
      <Field label="Aspect">
        <div className="flex gap-1">
          {(Object.keys(ASPECT_DIMENSIONS) as AspectChoice[]).map((a) => {
            const active = aspect === a;
            return (
              <button
                key={a}
                type="button"
                onClick={() => setAspect(a)}
                disabled={batchBusy}
                className={cn(
                  "rounded-sm px-2 py-1 text-[10.5px] transition-colors disabled:opacity-60",
                  active
                    ? "bg-accent-soft text-accent"
                    : "bg-panel-2 text-fg-default hover:bg-panel-3",
                )}
              >
                {a}
              </button>
            );
          })}
        </div>
      </Field>

      <div className="grid grid-cols-3 gap-2">
        {tiles.map((variant) => (
          <ThumbnailTile
            key={variant.key}
            variant={variant}
            empty={variants.length === 0}
            onUse={() => useVariant(variant)}
          />
        ))}
      </div>

      <FooterRow
        busy={batchBusy}
        primaryLabel={
          batchBusy
            ? "Generating..."
            : variants.length === 0
              ? "Generate 6 variants"
              : "Regenerate 6"
        }
        onCancel={onClose}
        onPrimary={() => void generateBatch()}
        primaryDisabled={batchBusy || !prompt.trim()}
      />
    </div>
  );
}

interface ThumbnailTileProps {
  variant: ThumbnailVariantState;
  empty: boolean;
  onUse: () => void;
}

function ThumbnailTile({ variant, empty, onUse }: ThumbnailTileProps) {
  if (empty) {
    return (
      <div className="aspect-video rounded-sm bg-panel-2 ring-1 ring-hairline" />
    );
  }
  return (
    <div className="flex flex-col gap-1">
      <div className="relative aspect-video overflow-hidden rounded-sm bg-panel-2 ring-1 ring-hairline">
        {variant.loading ? (
          <div className="grid h-full w-full place-items-center">
            <Loader2 className="size-4 animate-spin text-fg-muted" />
          </div>
        ) : variant.signedUrl ? (
          <img
            src={variant.signedUrl}
            alt={variant.filename ?? "variant"}
            className="size-full object-cover"
            loading="lazy"
          />
        ) : variant.error ? (
          <div className="grid h-full w-full place-items-center p-2 text-center font-mono text-[9px] text-danger">
            {variant.error}
          </div>
        ) : null}
      </div>
      <button
        type="button"
        onClick={onUse}
        disabled={!variant.signedUrl}
        className="inline-flex h-5 items-center justify-center gap-1 rounded-sm bg-panel-2 px-1.5 text-[10px] text-fg-default hover:bg-panel-3 disabled:opacity-40"
      >
        <Check className="size-2.5" />
        Use this
      </button>
    </div>
  );
}

function MusicForm({ onClose, onFlash }: FormProps) {
  const [prompt, setPrompt] = useState("");
  const [mood, setMood] = useState<Mood>("cinematic");
  const [duration, setDuration] = useState(20);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit() {
    const trimmed = prompt.trim();
    if (!trimmed) {
      setError("Write a prompt first");
      return;
    }
    setError(null);
    setBusy(true);
    const state = useEditorStore.getState();
    const projectId = state.project?.id;
    const timeline = state.timeline;
    const fullPrompt = `${mood} ${trimmed}`;
    try {
      const response = await apiClient.generateMusic({
        prompt: fullPrompt,
        duration_seconds: duration,
        project_id: projectId,
      });
      const assetDuration = response.duration_seconds ?? duration;
      registerGeneratedAsset({
        id: response.asset_id,
        filename: response.filename ?? `${response.asset_id}.wav`,
        signedUrl: response.signed_url,
        durationSeconds: assetDuration,
        contentType: response.content_type ?? "audio/wav",
        kind: "audio",
        generatedBy: "lyria",
      });
      const slot: MusicSlot = {
        mood,
        start: 0,
        duration: assetDuration,
        source: response.asset_id,
        status: "ready",
      };
      addMusicSlot(timeline, slot);
      onFlash?.("Music added");
      onClose();
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      setError(msg);
      onFlash?.(msg, "error");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-col gap-3">
      <Field label="Prompt">
        <textarea
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          rows={2}
          placeholder="warm piano motif with light percussion"
          disabled={busy}
          className="w-full resize-none rounded-sm border border-hairline bg-input px-2.5 py-2 font-mono text-[11px] leading-relaxed text-fg-strong outline-none placeholder:text-fg-faint disabled:opacity-60"
        />
      </Field>
      <Field label="Mood">
        <select
          value={mood}
          onChange={(e) => setMood(e.target.value as Mood)}
          disabled={busy}
          className="h-7 w-full rounded-sm border border-hairline bg-input px-2 text-[11px] text-fg-strong outline-none disabled:opacity-60"
        >
          {MOODS.map((m) => (
            <option key={m} value={m}>
              {m}
            </option>
          ))}
        </select>
      </Field>
      <Field label={`Duration - ${duration}s`}>
        <input
          type="range"
          min={5}
          max={60}
          step={1}
          value={duration}
          onChange={(e) => setDuration(Number(e.target.value))}
          disabled={busy}
          className="w-full accent-accent"
        />
      </Field>
      {error && <ErrorRow message={error} />}
      <FooterRow
        busy={busy}
        primaryLabel={busy ? "Generating..." : "Generate"}
        onCancel={onClose}
        onPrimary={() => void submit()}
        primaryDisabled={busy || !prompt.trim()}
      />
    </div>
  );
}

function SfxForm({ onClose, onFlash }: FormProps) {
  const [prompt, setPrompt] = useState("");
  const [duration, setDuration] = useState(1.5);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit() {
    const trimmed = prompt.trim();
    if (!trimmed) {
      setError("Write a prompt first");
      return;
    }
    setError(null);
    setBusy(true);
    const state = useEditorStore.getState();
    const projectId = state.project?.id;
    const playhead = state.playhead;
    const timeline = state.timeline;
    try {
      const response = await apiClient.generateSfx({
        prompt: trimmed,
        duration_seconds: duration,
        project_id: projectId,
      });
      const assetDuration = response.duration_seconds ?? duration;
      registerGeneratedAsset({
        id: response.asset_id,
        filename: response.filename ?? `${response.asset_id}.wav`,
        signedUrl: response.signed_url,
        durationSeconds: assetDuration,
        contentType: response.content_type ?? "audio/wav",
        kind: "audio",
        generatedBy: "lyria",
      });
      const placed = addSfxClip(timeline, {
        id: crypto.randomUUID(),
        source: response.asset_id,
        in: 0,
        out: assetDuration,
        start: playhead,
        transform: {},
      });
      if (placed) {
        onFlash?.("SFX added");
      } else {
        onFlash?.(`SFX ready: ${response.asset_id}`);
      }
      onClose();
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      setError(msg);
      onFlash?.(msg, "error");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-col gap-3">
      <Field label="Prompt">
        <input
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          placeholder="whoosh, glassy ding, low boom"
          disabled={busy}
          className="h-8 w-full rounded-sm border border-hairline bg-input px-2.5 font-mono text-[11px] text-fg-strong outline-none placeholder:text-fg-faint disabled:opacity-60"
        />
      </Field>
      <Field label={`Duration - ${duration.toFixed(1)}s`}>
        <input
          type="range"
          min={0.5}
          max={3.0}
          step={0.1}
          value={duration}
          onChange={(e) => setDuration(Number(e.target.value))}
          disabled={busy}
          className="w-full accent-accent"
        />
      </Field>
      {error && <ErrorRow message={error} />}
      <FooterRow
        busy={busy}
        primaryLabel={busy ? "Generating..." : "Generate"}
        onCancel={onClose}
        onPrimary={() => void submit()}
        primaryDisabled={busy || !prompt.trim()}
      />
    </div>
  );
}

interface FieldProps {
  label: string;
  children: React.ReactNode;
}

function Field({ label, children }: FieldProps) {
  return (
    <label className="flex flex-col gap-1.5">
      <span className="text-[9.5px] font-semibold uppercase tracking-wider text-fg-subtle">
        {label}
      </span>
      {children}
    </label>
  );
}

function ErrorRow({ message }: { message: string }) {
  return (
    <div className="rounded-sm border border-danger/40 bg-[rgba(225,96,96,0.10)] px-2 py-1.5 font-mono text-[10px] text-danger">
      {message}
    </div>
  );
}

interface FooterRowProps {
  busy: boolean;
  primaryLabel: string;
  onCancel: () => void;
  onPrimary: () => void;
  primaryDisabled?: boolean;
}

function FooterRow({
  busy,
  primaryLabel,
  onCancel,
  onPrimary,
  primaryDisabled,
}: FooterRowProps) {
  return (
    <div className="mt-1 flex items-center justify-end gap-2">
      <button
        type="button"
        onClick={onCancel}
        disabled={busy}
        className="inline-flex h-7 items-center rounded-sm bg-panel-2 px-3 text-[11px] text-fg-default hover:bg-panel-3 disabled:opacity-50"
      >
        Cancel
      </button>
      <button
        type="button"
        onClick={onPrimary}
        disabled={primaryDisabled}
        className="inline-flex h-7 items-center gap-1.5 rounded-sm bg-accent px-3 text-[11px] font-medium text-white hover:bg-accent-hover disabled:opacity-50"
      >
        {busy ? (
          <Loader2 className="size-3 animate-spin" />
        ) : (
          <Sparkles className="size-3" />
        )}
        {primaryLabel}
      </button>
    </div>
  );
}

interface RegisteredAssetInput {
  id: string;
  filename: string;
  signedUrl: string;
  durationSeconds: number | null;
  contentType: string;
  kind: Asset["kind"];
  generatedBy: NonNullable<Asset["generatedBy"]>;
}

function registerGeneratedAsset(input: RegisteredAssetInput) {
  const state = useEditorStore.getState();
  const existing = state.assets.find((a) => a.id === input.id);
  const next: Asset = {
    id: input.id,
    filename: input.filename,
    sizeBytes: 0,
    signedUrl: input.signedUrl,
    geminiFileName: null,
    durationSeconds: input.durationSeconds,
    contentType: input.contentType,
    kind: input.kind,
    status: "ready",
    pipeline: {
      upload: "ok",
      transcript: "ok",
      frames: "ok",
      timeline: "ok",
    },
    origin: "generated",
    generatedBy: input.generatedBy,
  };
  if (existing) {
    state.updateAsset(input.id, next);
  } else {
    state.addAsset(next);
  }
}

function addBRollSlot(timeline: Timeline | null, slot: BRollSlot) {
  if (!timeline) {
    useEditorStore.getState().setTimeline({
      duration: slot.start + slot.duration,
      tracks: [{ kind: "broll", broll: [slot] }],
      metadata: { target_aspect: "16:9" },
    });
    return;
  }
  const tracks = timeline.tracks.map((t) =>
    t.kind === "broll" ? { ...t, broll: [...(t.broll ?? []), slot] } : t,
  );
  if (!tracks.some((t) => t.kind === "broll")) {
    tracks.push({ kind: "broll", broll: [slot] });
  }
  useEditorStore.getState().setTimeline({ ...timeline, tracks });
}

function addMusicSlot(timeline: Timeline | null, slot: MusicSlot) {
  if (!timeline) {
    useEditorStore.getState().setTimeline({
      duration: slot.duration ?? 0,
      tracks: [{ kind: "music", music: [slot] }],
      metadata: { target_aspect: "16:9" },
    });
    return;
  }
  const tracks = timeline.tracks.map((t) =>
    t.kind === "music" ? { ...t, music: [...(t.music ?? []), slot] } : t,
  );
  if (!tracks.some((t) => t.kind === "music")) {
    tracks.push({ kind: "music", music: [slot] });
  }
  useEditorStore.getState().setTimeline({ ...timeline, tracks });
}

interface SfxClip {
  id: string;
  source: string;
  in: number;
  out: number;
  start: number;
  transform: Record<string, never>;
}

function addSfxClip(timeline: Timeline | null, clip: SfxClip): boolean {
  if (!timeline) return false;
  let placed = false;
  const tracks = timeline.tracks.map((t) => {
    if (placed) return t;
    if (t.kind === "audio") {
      placed = true;
      return { ...t, clips: [...(t.clips ?? []), clip] };
    }
    return t;
  });
  if (!placed) {
    tracks.push({ kind: "audio", clips: [clip] });
    placed = true;
  }
  useEditorStore.getState().setTimeline({ ...timeline, tracks });
  return placed;
}
