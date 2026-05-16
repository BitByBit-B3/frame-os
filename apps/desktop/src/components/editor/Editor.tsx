import { useEffect, useState } from "react";
import { CircleCheck, CircleAlert, Loader2 } from "lucide-react";
import { AssetsPanel } from "./AssetsPanel";
import { ChatPanel } from "./ChatPanel";
import { Preview } from "./Preview";
import { Timeline } from "./Timeline";
import { apiClient, type HealthStatus } from "@/lib/api";

/**
 * 3-pane editor shell: assets | preview+timeline | chat.
 * Health badge in the top bar proves the desktop ↔ backend wiring is alive.
 */
export function Editor() {
  const [health, setHealth] = useState<HealthStatus | null>(null);
  const [healthError, setHealthError] = useState<string | null>(null);

  useEffect(() => {
    apiClient
      .health()
      .then(setHealth)
      .catch((err: unknown) => {
        setHealthError(err instanceof Error ? err.message : String(err));
      });
  }, []);

  return (
    <div className="flex h-screen w-screen flex-col bg-surface text-on-surface">
      <header className="flex h-12 shrink-0 items-center gap-4 border-b border-outline-variant bg-surface-container px-4">
        <span className="font-mono text-sm font-semibold tracking-tight text-primary">
          FrameOS
        </span>
        <span className="text-xs text-on-surface-variant">untitled project</span>
        <div className="flex-1" />
        <HealthBadge health={health} error={healthError} />
      </header>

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
      backend · {health.env} · {health.version}
    </span>
  );
}
