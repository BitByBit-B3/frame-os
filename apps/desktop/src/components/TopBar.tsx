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
import { useEditorStore, type WorkspaceMode } from "@/stores/editor-store";
import { AIToolsPanel, type AITool } from "@/components/editor/AIToolsPanel";
import { cn } from "@/lib/utils";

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
  const [aiOpen, setAiOpen] = useState(false);

  function pickTool(_tool: AITool) {
    setAiOpen(false);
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
            <Sparkles className="size-3 text-accent" />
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
              <AIToolsPanel onPick={pickTool} />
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
    </header>
  );
}
