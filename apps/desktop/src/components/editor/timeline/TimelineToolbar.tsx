import {
  Grip,
  Scissors,
  Split,
  StepForward,
  Type,
  MapPin,
  Magnet,
  Link2,
  Minus,
  Plus,
  Maximize2,
} from "lucide-react";
import { cn } from "@/lib/utils";

export type TimelineTool = "select" | "razor" | "ripple" | "slip" | "type";

interface TimelineToolbarProps {
  title: string;
  tool: TimelineTool;
  setTool: (next: TimelineTool) => void;
  zoom: number;
  setZoom: (next: number) => void;
  snap: boolean;
  setSnap: (next: boolean) => void;
  linked: boolean;
  setLinked: (next: boolean) => void;
  onMarker?: () => void;
}

const TOOLS: ReadonlyArray<{ id: TimelineTool; title: string; Icon: typeof Grip }> = [
  { id: "select", title: "Selection (V)", Icon: Grip },
  { id: "razor", title: "Razor (C)", Icon: Scissors },
  { id: "ripple", title: "Ripple (B)", Icon: Split },
  { id: "slip", title: "Slip (Y)", Icon: StepForward },
  { id: "type", title: "Type (T)", Icon: Type },
];

export function TimelineToolbar({
  title,
  tool,
  setTool,
  zoom,
  setZoom,
  snap,
  setSnap,
  linked,
  setLinked,
  onMarker,
}: TimelineToolbarProps) {
  return (
    <div className="flex h-[30px] shrink-0 items-center gap-2 border-b border-hairline bg-toolbar px-2">
      <span className="text-[10.5px] font-semibold uppercase tracking-wider text-fg-muted">
        Timeline · {title}
      </span>

      <span className="ml-1.5 h-4 w-px bg-hairline" />

      <div className="flex gap-px">
        {TOOLS.map(({ id, title: tTitle, Icon }) => (
          <ToolbarButton
            key={id}
            title={tTitle}
            active={tool === id}
            onClick={() => setTool(id)}
          >
            <Icon className="size-3" />
          </ToolbarButton>
        ))}
      </div>

      <span className="h-4 w-px bg-hairline" />

      <ToolbarButton title="Marker (M)" onClick={onMarker}>
        <MapPin className="size-3" />
      </ToolbarButton>
      <ToolbarButton title="Snap (N)" active={snap} onClick={() => setSnap(!snap)}>
        <Magnet className="size-3" />
      </ToolbarButton>
      <ToolbarButton
        title="Linked"
        active={linked}
        onClick={() => setLinked(!linked)}
      >
        <Link2 className="size-3" />
      </ToolbarButton>

      <div className="flex-1" />

      <div className="flex items-center gap-0.5">
        <ToolbarButton
          title="Zoom out"
          onClick={() => setZoom(Math.max(0.5, zoom - 0.25))}
        >
          <Minus className="size-2.5" />
        </ToolbarButton>
        <span className="w-9 text-center font-mono text-[10px] text-fg-muted">
          {Math.round(zoom * 100)}%
        </span>
        <ToolbarButton
          title="Zoom in"
          onClick={() => setZoom(Math.min(8, zoom + 0.25))}
        >
          <Plus className="size-2.5" />
        </ToolbarButton>
        <ToolbarButton title="Fit" onClick={() => setZoom(1)}>
          <Maximize2 className="size-2.5" />
        </ToolbarButton>
      </div>
    </div>
  );
}

interface ToolbarButtonProps {
  title: string;
  active?: boolean;
  onClick?: () => void;
  children: React.ReactNode;
}

function ToolbarButton({ title, active, onClick, children }: ToolbarButtonProps) {
  return (
    <button
      type="button"
      title={title}
      onClick={onClick}
      className={cn(
        "grid size-[22px] place-items-center rounded-sm transition-colors",
        active
          ? "bg-accent-soft text-accent"
          : "text-fg-muted hover:bg-panel-3 hover:text-fg-strong",
      )}
    >
      {children}
    </button>
  );
}
