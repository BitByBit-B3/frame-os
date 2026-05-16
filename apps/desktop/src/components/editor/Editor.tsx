import { useEffect, useState } from "react";
import {
  CircleCheck,
  CircleAlert,
  Loader2,
  Download,
} from "lucide-react";
import { AssetsPanel } from "./AssetsPanel";
import { ChatPanel } from "./ChatPanel";
import { Preview } from "./Preview";
import { ProviderToggle } from "./ProviderToggle";
import { Timeline } from "./Timeline";
import { apiClient, type HealthStatus } from "@/lib/api";
import { useEditorStore } from "@/stores/editor-store";

export function Editor() {
  const [health, setHealth] = useState<HealthStatus | null>(null);
  const [healthError, setHealthError] = useState<string | null>(null);
  const activeAssetId = useEditorStore((s) => s.activeAssetId);
  const timeline = useEditorStore((s) => s.timeline);
  const isExporting = useEditorStore((s) => s.isExporting);
  const setExporting = useEditorStore((s) => s.setExporting);
  const setLastExportUrl = useEditorStore((s) => s.setLastExportUrl);
  const lastExportUrl = useEditorStore((s) => s.lastExportUrl);

  useEffect(() => {
    apiClient
      .health()
      .then(setHealth)
      .catch((err: unknown) => {
        setHealthError(err instanceof Error ? err.message : String(err));
      });
  }, []);

  async function onExport() {
    if (!activeAssetId || !timeline) return;
    setExporting(true);
    try {
      const result = await apiClient.exportTimeline(activeAssetId, timeline);
      setLastExportUrl(result.signed_url);
      const a = document.createElement("a");
      a.href = result.signed_url;
      a.download = `frameos-export-${Date.now()}.mp4`;
      a.target = "_blank";
      a.rel = "noreferrer";
      a.click();
    } catch (err) {
      console.error("export failed", err);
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
          className="inline-flex items-center gap-1.5 rounded-sm bg-secondary-container px-3 py-1 text-xs font-semibold text-on-secondary-container transition-colors hover:bg-secondary-container/80 disabled:cursor-not-allowed disabled:opacity-40"
        >
          {isExporting ? (
            <Loader2 className="size-3 animate-spin" />
          ) : (
            <Download className="size-3" />
          )}
          {isExporting ? "exporting" : "Export MP4"}
        </button>
        <ProviderToggle />
        <HealthBadge health={health} error={healthError} />
      </header>

      {lastExportUrl && (
        <div className="flex h-7 shrink-0 items-center gap-2 bg-primary-container/30 px-4 text-[11px] text-on-primary-container">
          last export ready:
          <a
            href={lastExportUrl}
            target="_blank"
            rel="noreferrer"
            className="font-mono underline-offset-2 hover:underline"
          >
            {lastExportUrl.split("/").pop()?.split("?")[0]}
          </a>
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
