import { useEffect, useState } from "react";
import { Cloud, Cpu, ChevronDown } from "lucide-react";
import { apiClient, type ProvidersResponse } from "@/lib/api";
import { useEditorStore, type LLMProvider } from "@/stores/editor-store";
import { cn } from "@/lib/utils";

export function ProviderToggle() {
  const provider = useEditorStore((s) => s.provider);
  const setProvider = useEditorStore((s) => s.setProvider);
  const [status, setStatus] = useState<ProvidersResponse | null>(null);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const tick = () => {
      apiClient
        .providers()
        .then((r) => {
          if (!cancelled) setStatus(r);
        })
        .catch(() => {
          if (!cancelled) setStatus(null);
        });
    };
    tick();
    const id = window.setInterval(tick, 30_000);
    return () => {
      cancelled = true;
      window.clearInterval(id);
    };
  }, []);

  const current = status?.providers.find((p) => p.name === provider);
  const Icon = provider === "gemini" ? Cloud : Cpu;
  const label = provider === "gemini" ? "Gemini" : "Local";

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="inline-flex items-center gap-2 rounded-sm bg-surface-variant px-2 py-1 font-mono text-xs text-on-surface-variant transition-colors hover:bg-surface-container-high"
      >
        <span
          className={cn(
            "size-1.5 rounded-full",
            current?.available ? "bg-accent-strong" : "bg-error",
          )}
          aria-label={current?.available ? "available" : "unavailable"}
        />
        <Icon className="size-3" />
        <span>{label}</span>
        <ChevronDown className="size-3 opacity-60" />
      </button>

      {open && (
        <div
          className="absolute right-0 top-8 z-10 w-64 rounded-md border border-outline-variant bg-surface-container-high p-1 shadow-lg"
          onMouseLeave={() => setOpen(false)}
        >
          {(["gemini", "local"] as const).map((p) => {
            const s = status?.providers.find((x) => x.name === p);
            const ActiveIcon = p === "gemini" ? Cloud : Cpu;
            return (
              <button
                key={p}
                type="button"
                onClick={() => {
                  setProvider(p as LLMProvider);
                  setOpen(false);
                }}
                className={cn(
                  "flex w-full items-start gap-2 rounded-sm px-2 py-1.5 text-left text-xs transition-colors hover:bg-surface-variant",
                  p === provider && "bg-primary-container/40",
                )}
              >
                <ActiveIcon className="mt-0.5 size-3 shrink-0 text-on-surface-variant" />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-on-surface">
                      {p === "gemini" ? "Gemini" : "Local Ollama"}
                    </span>
                    <span
                      className={cn(
                        "size-1.5 rounded-full",
                        s?.available ? "bg-accent-strong" : "bg-error",
                      )}
                    />
                  </div>
                  <div className="font-mono text-[10px] text-on-surface-variant/70">
                    {s ? s.default_models.text : "-"}
                  </div>
                  <div className="text-[10px] text-on-surface-variant/60">
                    {p === "gemini"
                      ? "cloud, paid, native video"
                      : "host metal, free, per-frame vision"}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
