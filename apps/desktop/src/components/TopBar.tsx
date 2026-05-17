import { useState } from "react";
import {
  ChevronDown,
  Sparkles,
  ChevronLeft,
  Download,
  Loader2,
  X,
} from "lucide-react";
import { Kbd } from "@/components/atoms/Kbd";
import {
  useEditorStore,
  type AutoTool,
  type WorkspaceMode,
} from "@/stores/editor-store";
import { AIToolsPanel, type AITool } from "@/components/editor/AIToolsPanel";
import {
  GenerateModal,
  type GenerateKind,
} from "@/components/editor/GenerateModal";
import {
  CaptionsToolsModal,
  type CaptionsToolKind,
} from "@/components/editor/CaptionsToolsModal";
import { apiClient } from "@/lib/api";
import type { Timeline, TimelineMarker } from "@/types/timeline";
import { cn } from "@/lib/utils";

const AUTO_TOOL_IDS: ReadonlySet<string> = new Set([
  "find-hook",
  "remove-sil",
  "auto-reframe",
  "chapter",
]);

function isAutoTool(id: string): id is AutoTool {
  return AUTO_TOOL_IDS.has(id);
}

const GEN_TOOL_MAP: Record<string, GenerateKind> = {
  "gen-broll": "broll",
  "gen-thumb": "thumbnail",
  "gen-music": "music",
  "gen-sfx": "sfx",
};

const CAPTIONS_TOOL_MAP: Record<string, CaptionsToolKind> = {
  "restyle-cap": "restyle",
  "cut-by-text": "cut",
  "export-srt": "export",
};

const WORKSPACES: ReadonlyArray<{ id: WorkspaceMode; label: string }> = [
  { id: "edit", label: "Edit" },
  { id: "color", label: "Color" },
  { id: "captions", label: "Captions" },
  { id: "audio", label: "Audio" },
  { id: "deliver", label: "Deliver" },
];

interface TopBarProps {
  onExport?: () => void;
  exportDisabled?: boolean;
  isExporting?: boolean;
  savedLabel?: string;
  resolutionLabel?: string;
  dirty?: boolean;
}

export function TopBar({
  onExport,
  exportDisabled,
  isExporting,
  savedLabel = "Saved . 12s",
  resolutionLabel = "1920x1080 . 30fps",
  dirty,
}: TopBarProps) {
  const setCurrentView = useEditorStore((s) => s.setCurrentView);
  const workspace = useEditorStore((s) => s.workspace);
  const setWorkspace = useEditorStore((s) => s.setWorkspace);
  const project = useEditorStore((s) => s.project);
  const toggleCommandPalette = useEditorStore((s) => s.toggleCommandPalette);
  const autoBusy = useEditorStore((s) => s.autoBusy);
  const setAutoBusy = useEditorStore((s) => s.setAutoBusy);
  const setTimeline = useEditorStore((s) => s.setTimeline);
  const setTimelineFromServer = useEditorStore((s) => s.setTimelineFromServer);
  const setMarkers = useEditorStore((s) => s.setMarkers);
  const [aiOpen, setAiOpen] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [statusKind, setStatusKind] = useState<"info" | "error">("info");
  const [generateKind, setGenerateKind] = useState<GenerateKind | null>(null);
  const [captionsKind, setCaptionsKind] = useState<CaptionsToolKind | null>(null);

  function flash(message: string, kind: "info" | "error" = "info") {
    setStatusMsg(message);
    setStatusKind(kind);
    window.setTimeout(() => {
      setStatusMsg((prev) => (prev === message ? null : prev));
    }, 4000);
  }

  async function pickTool(tool: AITool) {
    setAiOpen(false);
    if (tool.id in GEN_TOOL_MAP) {
      setGenerateKind(GEN_TOOL_MAP[tool.id]!);
      return;
    }
    if (tool.id in CAPTIONS_TOOL_MAP) {
      setCaptionsKind(CAPTIONS_TOOL_MAP[tool.id]!);
      return;
    }
    if (!isAutoTool(tool.id)) return;
    if (autoBusy) return;

    const state = useEditorStore.getState();
    const assetId = state.activeAssetId;
    const timeline = state.timeline;
    const projectId = state.activeProjectId;
    const targetAspect = state.project?.targetAspect ?? "9:16";

    const needsTimeline =
      tool.id === "remove-sil" || tool.id === "auto-reframe";
    if (!assetId || (needsTimeline && !timeline)) {
      flash("Need an active asset / timeline first", "error");
      return;
    }

    setAutoBusy(tool.id);
    try {
      if (tool.id === "find-hook") {
        const response = await apiClient.findViralHook(assetId, {
          projectId,
        });
        setTimelineFromServer(response.timeline as unknown as Timeline);
        flash(`Hook: ${response.reason} (${response.score.toFixed(0)})`);
      } else if (tool.id === "remove-sil") {
        const response = await apiClient.removeSilences(assetId, timeline);
        setTimeline(response.timeline as unknown as Timeline);
        flash(
          `Removed ${response.num_silences} silences (-${response.removed_seconds.toFixed(1)}s)`,
        );
      } else if (tool.id === "auto-reframe") {
        const response = await apiClient.autoReframe(assetId, timeline, {
          targetAspect,
        });
        setTimeline(response.timeline as unknown as Timeline);
        flash(`Reframed to ${targetAspect}`);
      } else if (tool.id === "chapter") {
        const response = await apiClient.generateChapters(assetId, {
          projectId,
        });
        const markers = response.markers as TimelineMarker[];
        setMarkers(markers);
        flash(`Generated ${markers.length} chapters`);
      }
    } catch (err) {
      flash(err instanceof Error ? err.message : String(err), "error");
    } finally {
      setAutoBusy(null);
    }
  }

  return (
    <header className="relative flex h-9 shrink-0 items-center gap-2.5 border-b border-hairline bg-toolbar px-2.5 text-[11px]">
      <button
        type="button"
        title="Back to projects"
        onClick={() => setCurrentView("splash")}
        className="flex h-[22px] items-center gap-1 rounded-sm px-1.5 text-fg-muted transition-colors hover:bg-panel-3 hover:text-fg-strong"
      >
        <ChevronLeft className="size-3" />
      </button>

      <button
        type="button"
        title="Back to projects"
        onClick={() => setCurrentView("splash")}
        className="flex min-w-[200px] items-center gap-1.5 rounded-sm px-1 font-medium text-fg-strong transition-colors hover:bg-panel-3"
      >
        <div className="grid size-[18px] place-items-center rounded-sm bg-accent text-[10px] font-bold text-white">
          F
        </div>
        <span className="truncate">{project?.name ?? "untitled"}</span>
        {dirty && (
          <span
            title="Unsaved changes"
            className="size-[5px] rounded-full bg-warning"
          />
        )}
        <span className="text-fg-faint">.</span>
        <span className="font-normal text-fg-subtle">{resolutionLabel}</span>
      </button>

      <div className="absolute left-1/2 top-1/2 flex -translate-x-1/2 -translate-y-1/2 items-center gap-0 rounded-md bg-panel p-[2px]">
        {WORKSPACES.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => {
              setWorkspace(tab.id);
              setCurrentView("editor");
            }}
            className={cn(
              "h-[22px] rounded-sm px-3 text-[11px] font-medium transition-colors",
              workspace === tab.id
                ? "bg-panel-3 text-fg-strong"
                : "text-fg-muted hover:text-fg-default",
            )}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <div className="ml-auto flex min-w-[200px] items-center justify-end gap-1.5">
        {statusMsg && (
          <span
            className={cn(
              "inline-flex h-[22px] max-w-[280px] items-center gap-1.5 truncate rounded-sm px-2 text-[10.5px]",
              statusKind === "error"
                ? "bg-[rgba(225,96,96,0.10)] text-danger"
                : "bg-panel-2 text-fg-default",
            )}
          >
            {statusMsg}
          </span>
        )}
        <span className="inline-flex h-[22px] items-center gap-1.5 px-2 font-mono text-[10.5px] text-fg-muted">
          <span className="size-[5px] rounded-full bg-success" />
          {savedLabel}
        </span>
        <div className="relative">
          <button
            type="button"
            onClick={() => setAiOpen((o) => !o)}
            title="AI Tools (Cmd+Shift+A)"
            className={cn(
              "inline-flex h-5 items-center gap-1 rounded-sm px-1.5 text-[10.5px] font-medium transition-colors",
              aiOpen
                ? "bg-accent-soft text-accent"
                : "bg-panel-2 text-fg-default hover:bg-panel-3 hover:text-fg-strong",
            )}
          >
            {autoBusy ? (
              <Loader2 className="size-3 animate-spin text-accent" />
            ) : (
              <Sparkles className="size-3 text-accent" />
            )}
            AI Tools
            <ChevronDown className="size-2.5" />
          </button>
          {aiOpen && (
            <div
              className="absolute right-0 top-[calc(100%+4px)] z-50 max-h-[460px] w-[380px] overflow-y-auto rounded-md border border-border bg-panel p-2.5"
              style={{ boxShadow: "0 8px 24px rgba(0,0,0,0.5)" }}
            >
              <div className="mb-2 flex items-center gap-1.5 border-b border-hairline pb-1.5">
                <Sparkles className="size-3 text-accent" />
                <span className="text-[11px] font-semibold">AI Tools</span>
                <span className="text-[10px] text-fg-subtle">20 actions</span>
                <div className="flex-1" />
                <button
                  type="button"
                  onClick={() => setAiOpen(false)}
                  className="grid size-[22px] place-items-center rounded-sm text-fg-muted hover:bg-panel-3 hover:text-fg-strong"
                >
                  <X className="size-3" />
                </button>
              </div>
              <AIToolsPanel
                onPick={(tool) => {
                  void pickTool(tool);
                }}
                busyId={autoBusy ?? undefined}
              />
            </div>
          )}
        </div>
        <button
          type="button"
          title="Open command palette"
          onClick={toggleCommandPalette}
          className="inline-flex h-[22px] items-center gap-1 rounded-sm px-1.5 font-mono text-[10.5px] text-fg-muted transition-colors hover:bg-panel-3 hover:text-fg-strong"
        >
          <Kbd>{"⌘"}</Kbd>
          <Kbd>K</Kbd>
        </button>
        <button
          type="button"
          onClick={onExport}
          disabled={exportDisabled}
          className={cn(
            "inline-flex h-6 items-center gap-1 rounded-sm bg-accent px-2.5 text-[11px] font-medium text-white transition-colors hover:bg-accent-hover",
            exportDisabled && "cursor-not-allowed opacity-40",
          )}
        >
          {isExporting ? (
            <Loader2 className="size-3 animate-spin" />
          ) : (
            <Download className="size-3" />
          )}
          {isExporting ? "Rendering" : "Export"}
        </button>
      </div>
      <GenerateModal
        open={generateKind != null}
        kind={generateKind}
        onClose={() => setGenerateKind(null)}
        onFlash={flash}
      />
      <CaptionsToolsModal
        open={captionsKind != null}
        kind={captionsKind}
        onClose={() => setCaptionsKind(null)}
        onFlash={flash}
      />
    </header>
  );
}
