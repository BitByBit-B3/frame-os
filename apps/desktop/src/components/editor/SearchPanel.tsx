import { useState } from "react";
import { Search, Loader2, Image as ImageIcon, MessageSquare } from "lucide-react";
import { apiClient, type SearchHit } from "@/lib/api";
import { useEditorStore } from "@/stores/editor-store";
import { cn } from "@/lib/utils";

export function SearchPanel() {
  const activeAssetId = useEditorStore((s) => s.activeAssetId);
  const setPlayhead = useEditorStore((s) => s.setPlayhead);
  const [query, setQuery] = useState("");
  const [hits, setHits] = useState<SearchHit[]>([]);
  const [searching, setSearching] = useState(false);
  const [scopeActive, setScopeActive] = useState(true);
  const [error, setError] = useState<string | null>(null);

  async function run() {
    const q = query.trim();
    if (!q || searching) return;
    setError(null);
    setSearching(true);
    try {
      const response = await apiClient.search(q, scopeActive ? activeAssetId : null);
      setHits(response.hits);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setSearching(false);
    }
  }

  function jumpTo(hit: SearchHit) {
    setPlayhead(hit.timestamp);
  }

  return (
    <div className="flex flex-col gap-2 border-t border-outline-variant p-3">
      <div className="flex items-center justify-between">
        <h2 className="text-xs font-medium uppercase tracking-wide text-on-surface-variant">
          Search
        </h2>
        <label className="flex cursor-pointer items-center gap-1 text-[10px] text-on-surface-variant">
          <input
            type="checkbox"
            checked={scopeActive}
            onChange={(e) => setScopeActive(e.target.checked)}
            className="size-3 accent-primary"
          />
          this asset
        </label>
      </div>

      <div className="flex gap-1">
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") run();
          }}
          placeholder="search frames + transcript"
          className="min-w-0 flex-1 rounded-md border border-outline-variant bg-surface px-2 py-1.5 text-xs placeholder:text-on-surface-variant/50 focus:border-primary focus:outline-none"
        />
        <button
          type="button"
          onClick={run}
          disabled={!query.trim() || searching}
          className="rounded-md bg-primary px-2 text-on-primary transition-colors hover:bg-primary/90 disabled:opacity-40"
          aria-label="search"
        >
          {searching ? (
            <Loader2 className="size-3 animate-spin" />
          ) : (
            <Search className="size-3" />
          )}
        </button>
      </div>

      {error && (
        <p className="rounded-sm bg-error-container px-2 py-1 text-[10px] text-on-error-container">
          {error}
        </p>
      )}

      <div className="max-h-72 min-h-0 space-y-1 overflow-auto">
        {hits.length === 0 && !searching && !error && (
          <p className="text-[10px] text-on-surface-variant/50">
            index an asset first (button in the asset row), then search.
          </p>
        )}
        {hits.map((hit) => {
          const Icon = hit.kind === "frame" ? ImageIcon : MessageSquare;
          return (
            <button
              key={`${hit.asset_id}-${hit.timestamp}-${hit.kind}-${hit.text.slice(0, 8)}`}
              type="button"
              onClick={() => jumpTo(hit)}
              className={cn(
                "flex w-full flex-col gap-0.5 rounded-sm border border-outline-variant bg-surface-container-high px-2 py-1.5 text-left text-[11px] transition-colors hover:border-primary",
              )}
            >
              <div className="flex items-center gap-1.5 text-on-surface-variant">
                <Icon className="size-3 shrink-0" />
                <span className="font-mono">{hit.timestamp.toFixed(1)}s</span>
                <span className="opacity-50">·</span>
                <span className="opacity-60">{hit.kind}</span>
                <span className="ml-auto opacity-50">
                  {(hit.score * 100).toFixed(0)}%
                </span>
              </div>
              <div className="line-clamp-2 text-on-surface">{hit.text}</div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
