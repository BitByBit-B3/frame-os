import { useState } from "react";
import { Search, Loader2, Image as ImageIcon, MessageSquare } from "lucide-react";
import { apiClient, type SearchHit } from "@/lib/api";
import { useEditorStore } from "@/stores/editor-store";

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
    <div className="flex flex-col gap-1.5 border-t border-hairline pt-2">
      <div className="flex items-center justify-between">
        <h2 className="text-[10.5px] font-semibold uppercase tracking-wider text-fg-muted">
          Search
        </h2>
        <label className="flex cursor-pointer items-center gap-1 text-[9.5px] text-fg-muted">
          <input
            type="checkbox"
            checked={scopeActive}
            onChange={(e) => setScopeActive(e.target.checked)}
            className="size-3 accent-accent"
          />
          this asset
        </label>
      </div>

      <div className="flex items-center gap-1.5 rounded-sm border border-hairline bg-input px-2 focus-within:border-accent">
        <Search className="size-3 text-fg-muted" />
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") run();
          }}
          placeholder="search frames + transcript"
          className="h-6 min-w-0 flex-1 bg-transparent text-[10.5px] outline-none placeholder:text-fg-subtle"
        />
        <button
          type="button"
          onClick={run}
          disabled={!query.trim() || searching}
          className="grid size-5 place-items-center rounded-sm bg-accent text-white transition-colors hover:bg-accent-hover disabled:opacity-40"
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
        <p className="rounded-sm border border-danger/40 bg-[rgba(225,96,96,0.10)] px-2 py-1 text-[10px] text-danger">
          {error}
        </p>
      )}

      <div className="nle-scroll max-h-72 min-h-0 space-y-1 overflow-auto">
        {hits.length === 0 && !searching && !error && (
          <p className="text-[10px] text-fg-subtle">
            Index an asset first, then search.
          </p>
        )}
        {hits.map((hit) => {
          const Icon = hit.kind === "frame" ? ImageIcon : MessageSquare;
          return (
            <button
              key={`${hit.asset_id}-${hit.timestamp}-${hit.kind}-${hit.text.slice(0, 8)}`}
              type="button"
              onClick={() => jumpTo(hit)}
              className="flex w-full flex-col gap-0.5 rounded-sm border border-hairline bg-panel-2 px-2 py-1.5 text-left text-[11px] transition-colors hover:border-accent"
            >
              <div className="flex items-center gap-1.5 text-fg-muted">
                <Icon className="size-3 shrink-0" />
                <span className="font-mono">{hit.timestamp.toFixed(1)}s</span>
                <span className="opacity-50">·</span>
                <span className="opacity-60">{hit.kind}</span>
                <span className="ml-auto opacity-50">
                  {(hit.score * 100).toFixed(0)}%
                </span>
              </div>
              <div className="line-clamp-2 text-fg-default">{hit.text}</div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
