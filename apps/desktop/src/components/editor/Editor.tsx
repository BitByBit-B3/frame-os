import { useEffect, useState } from "react";
import {
  CircleCheck,
  CircleAlert,
  Loader2,
  Download,
  Film,
  Clock,
  Subtitles,
  X,
} from "lucide-react";
import { AssetsPanel } from "./AssetsPanel";
import { ChatPanel } from "./ChatPanel";
import { Preview } from "./Preview";
import { ProviderToggle } from "./ProviderToggle";
import { Timeline } from "./Timeline";
import { apiClient, type ExportResponse, type HealthStatus } from "@/lib/api";
import { useEditorStore } from "@/stores/editor-store";

interface LastExport {
  url: string;
  durationSeconds: number;
  clipCount: number;
  captionCount: number;
  sizeBytes: number | null;
  finishedAt: number;
  filename: string;
}

export function Editor() {
  const [health, setHealth] = useState<HealthStatus | null>(null);
  const [healthError, setHealthError] = useState<string | null>(null);
  const [exportInfo, setExportInfo] = useState<LastExport | null>(null);
  const [exportError, setExportError] = useState<string | null>(null);
  const activeAssetId = useEditorStore((s) => s.activeAssetId);
  const timeline = useEditorStore((s) => s.timeline);
  const isExporting = useEditorStore((s) => s.isExporting);
  const setExporting = useEditorStore((s) => s.setExporting);
  const setLastExportUrl = useEditorStore((s) => s.setLastExportUrl);

  useEffect(() => {
    apiClient
      .health()
      .then(setHealth)
      .catch((err: unknown) => {
        setHealthError(err instanceof Error ? err.message : String(err));
      });
  }, []);

  async function onExport(): Promise<void> {
    if (!activeAssetId || !timeline) return;
    setExportError(null);
    setExporting(true);
    try {
      const result: ExportResponse = await apiClient.exportTimeline(
        activeAssetId,
        timeline,
      );
      setLastExportUrl(result.signed_url);
      let sizeBytes: number | null = null;
      try {
        const head = await fetch(result.signed_url, { method: "HEAD" });
        const len = head.headers.get("content-length");
        if (len) sizeBytes = parseInt(len, 10);
      } catch {
        /* ignore HEAD failure */
      }
      const filename = `frameos-${Date.now()}.mp4`;
      setExportInfo({
        url: result.signed_url,
        durationSeconds: result.duration_seconds,
        clipCount: result.clip_count,
        captionCount: result.caption_count ?? 0,
        sizeBytes,
        finishedAt: Date.now(),
        filename,
      });
      const a = document.createElement("a");
      a.href = result.signed_url;
      a.download = filename;
      a.target = "_blank";
      a.rel = "noreferrer";
      a.click();
    } catch (err) {
      setExportError(err instanceof Error ? err.message : String(err));
    } finally {
      setExporting(false);
    }
  }

  const canExport = Boolean(activeAssetId && timeline && !isExporting);

  return (
    <div className="flex h-screen w-screen flex-col bg-surface text-on-surface">
      <header className="flex h-12 shrink-0 items-center gap-4 border-b border-outline-variant bg-surface-container px-4">
        <span className="font-mono text-sm font-semibold tracking-tight text-primary">
          FrameOS
        </span>
        <span className="text-xs text-on-surface-variant">untitled project</span>
        <div className="flex-1" />
        <button
          type="button"
          onClick={onExport}
          disabled={!canExport}
          className="inline-flex items-center gap-1.5 rounded-md bg-primary px-3 py-1.5 text-xs font-semibold text-on-primary shadow-sm transition-colors hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-40"
        >
          {isExporting ? (
            <Loader2 className="size-3 animate-spin" />
          ) : (
            <Download className="size-3" />
          )}
          {isExporting ? "rendering mp4..." : "Export MP4"}
        </button>
        <ProviderToggle />
        <HealthBadge health={health} error={healthError} />
      </header>

      {exportInfo && (
        <ExportBanner info={exportInfo} onDismiss={() => setExportInfo(null)} />
      )}
      {exportError && !isExporting && (
        <div className="flex h-9 shrink-0 items-center gap-2 bg-error-container/60 px-4 text-[11px] text-on-error-container">
          <CircleAlert className="size-3" />
          <span>export failed: {exportError}</span>
          <button
            type="button"
            onClick={() => setExportError(null)}
            className="ml-auto opacity-70 hover:opacity-100"
          >
            <X className="size-3" />
          </button>
        </div>
      )}

      <main className="flex min-h-0 flex-1">
        <aside className="w-[280px] shrink-0 border-r border-outline-variant bg-surface-container">
          <AssetsPanel />
        </aside>
        <section className="flex min-w-0 flex-1 flex-col">
          <div className="flex-1 bg-surface">
            <Preview />
          </div>
          <div className="h-[280px] shrink-0 border-t border-outline-variant bg-surface-container">
            <Timeline />
          </div>
        </section>
        <aside className="w-[380px] shrink-0 border-l border-outline-variant bg-surface-container">
          <ChatPanel />
        </aside>
      </main>
    </div>
  );
}

function formatBytes(bytes: number | null): string {
  if (bytes == null) return "—";
  if (bytes < 1024) return `${bytes}B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)}KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)}MB`;
}

function ExportBanner({
  info,
  onDismiss,
}: {
  info: LastExport;
  onDismiss: () => void;
}) {
  return (
    <div className="flex h-11 shrink-0 items-center gap-4 border-b border-accent-strong/30 bg-accent-strong/10 px-4 text-[11px] text-on-surface">
      <CircleCheck className="size-3.5 shrink-0 text-accent-strong" />
      <span className="font-semibold">exported</span>
      <span className="inline-flex items-center gap-1 text-on-surface-variant">
        <Clock className="size-3" />
        {info.durationSeconds.toFixed(1)}s
      </span>
      <span className="inline-flex items-center gap-1 text-on-surface-variant">
        <Film className="size-3" />
        {info.clipCount} clip{info.clipCount === 1 ? "" : "s"}
      </span>
      <span className="inline-flex items-center gap-1 text-on-surface-variant">
        <Subtitles className="size-3" />
        {info.captionCount} caption{info.captionCount === 1 ? "" : "s"}
      </span>
      <span className="text-on-surface-variant">{formatBytes(info.sizeBytes)}</span>
      <span className="font-mono text-[10px] text-on-surface-variant/60">
        {info.filename}
      </span>
      <div className="flex-1" />
      <a
        href={info.url}
        download={info.filename}
        target="_blank"
        rel="noreferrer"
        className="inline-flex items-center gap-1 rounded-sm bg-primary px-2 py-1 font-semibold text-on-primary hover:bg-primary/90"
      >
        <Download className="size-3" />
        download
      </a>
      <button
        type="button"
        onClick={onDismiss}
        className="opacity-60 hover:opacity-100"
        aria-label="dismiss"
      >
        <X className="size-3.5" />
      </button>
    </div>
  );
}

function HealthBadge({
  health,
  error,
}: {
  health: HealthStatus | null;
  error: string | null;
}) {
  if (error) {
    return (
      <span className="inline-flex items-center gap-1 rounded-sm bg-error-container px-2 py-1 font-mono text-xs text-on-error-container">
        <CircleAlert className="size-3" />
        backend offline
      </span>
    );
  }
  if (!health) {
    return (
      <span className="inline-flex items-center gap-1 rounded-sm bg-surface-variant px-2 py-1 font-mono text-xs text-on-surface-variant">
        <Loader2 className="size-3 animate-spin" />
        checking backend
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-sm bg-primary-container px-2 py-1 font-mono text-xs text-on-primary-container">
      <CircleCheck className="size-3" />
      backend {health.env} {health.version}
    </span>
  );
}
