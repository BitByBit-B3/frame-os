import { ChevronDown, Sparkles, ChevronLeft, Download, Loader2 } from "lucide-react";
import { Kbd } from "@/components/atoms/Kbd";
import { useEditorStore, type WorkspaceMode } from "@/stores/editor-store";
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
  savedLabel = "Saved",
  resolutionLabel = "1920x1080 30fps",
  dirty,
}: TopBarProps) {
  const setCurrentView = useEditorStore((s) => s.setCurrentView);
  const workspace = useEditorStore((s) => s.workspace);
  const setWorkspace = useEditorStore((s) => s.setWorkspace);
  const project = useEditorStore((s) => s.project);

  return (
    <header className="flex h-9 shrink-0 items-center gap-3 border-b border-hairline bg-toolbar px-3 text-[11px]">
      <button
        type="button"
        title="Back to projects"
        onClick={() => setCurrentView("splash")}
        className="flex h-6 items-center gap-1 rounded-sm px-1.5 text-fg-muted transition-colors hover:bg-panel-3 hover:text-fg-strong"
      >
        <ChevronLeft className="size-3" />
        <span>Projects</span>
      </button>

      <div className="flex min-w-0 items-center gap-1.5 text-fg-strong">
        <div className="grid size-[18px] place-items-center rounded-sm bg-accent text-[10px] font-bold text-white">
          F
        </div>
        <span className="truncate font-medium">{project?.name ?? "untitled"}</span>
        {dirty && (
          <span
            title="Unsaved changes"
            className="size-[5px] rounded-full bg-warning"
          />
        )}
        <span className="text-fg-faint">·</span>
        <span className="font-normal text-fg-subtle">{resolutionLabel}</span>
      </div>

      <div className="ml-auto mr-auto flex items-center gap-0 rounded-md border border-hairline bg-panel p-[2px]">
        {WORKSPACES.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setWorkspace(tab.id)}
            className={cn(
              "h-[22px] rounded-sm px-3 text-[11px] font-medium transition-colors",
              workspace === tab.id
                ? "bg-panel-3 text-fg-strong shadow-[inset_0_0_0_1px_var(--hairline)]"
                : "text-fg-muted hover:text-fg-default",
            )}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <div className="flex min-w-[180px] items-center justify-end gap-1.5">
        <span className="flex h-[22px] items-center gap-1.5 px-2 font-mono text-[10.5px] text-fg-muted">
          <span className="size-[5px] rounded-full bg-success" />
          {savedLabel}
        </span>
        <button
          type="button"
          title="AI Tools"
          className="inline-flex h-5 items-center gap-1 rounded-sm border border-hairline bg-panel-2 px-2 text-[10.5px] text-fg-default transition-colors hover:bg-panel-3 hover:text-fg-strong"
        >
          <Sparkles className="size-3 text-accent" />
          AI Tools
          <ChevronDown className="size-2.5" />
        </button>
        <span className="flex h-[22px] items-center gap-1 px-1.5 font-mono text-[10.5px] text-fg-muted">
          <Kbd>{"⌘"}</Kbd>
          <Kbd>K</Kbd>
        </span>
        <button
          type="button"
          onClick={onExport}
          disabled={exportDisabled}
          className={cn(
            "inline-flex h-6 items-center gap-1 rounded-sm border border-accent bg-accent px-2.5 text-[11px] font-medium text-white transition-colors hover:bg-accent-hover",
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
