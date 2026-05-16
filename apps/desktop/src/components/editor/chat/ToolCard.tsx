import { cn } from "@/lib/utils";

export type ToolStatus = "running" | "done" | "failed";

export interface ToolCardData {
  id: string;
  name: string;
  status: ToolStatus;
  args: Record<string, unknown>;
  result?: string;
}

interface ToolCardProps {
  tool: ToolCardData;
}

function statusGlyph(status: ToolStatus): string {
  if (status === "done") return "checkmark";
  if (status === "failed") return "cross";
  return "spinner";
}

function StatusIcon({ status }: { status: ToolStatus }) {
  const glyph = statusGlyph(status);
  if (glyph === "checkmark") {
    return <span className="font-mono text-success">{"✓"}</span>;
  }
  if (glyph === "cross") {
    return <span className="font-mono text-danger">{"✕"}</span>;
  }
  return <span className="font-mono text-gen">{"◐"}</span>;
}

function statusLabel(status: ToolStatus): string {
  if (status === "done") return "done";
  if (status === "failed") return "failed";
  return "running";
}

export function ToolCard({ tool }: ToolCardProps) {
  const pillClass =
    tool.status === "done"
      ? "border-success/40 bg-success/15 text-success"
      : tool.status === "failed"
        ? "border-danger/40 bg-danger/15 text-danger"
        : "border-gen/40 bg-gen/15 text-gen";

  const argEntries = Object.entries(tool.args).slice(0, 3);

  return (
    <div className="rounded-sm border border-hairline bg-panel-2 px-2 py-1.5 text-[10.5px]">
      <div className="flex items-center gap-1.5">
        <StatusIcon status={tool.status} />
        <span className="font-mono font-medium text-fg-strong">{tool.name}</span>
        <div className="flex-1" />
        <span
          className={cn(
            "rounded-sm border px-1.5 py-[1px] text-[9px] font-medium",
            pillClass,
          )}
        >
          {statusLabel(tool.status)}
        </span>
      </div>
      {argEntries.length > 0 && (
        <div className="mt-[3px] flex flex-wrap gap-1.5 font-mono text-[9.5px] text-fg-muted">
          {argEntries.map(([key, value]) => (
            <span key={key}>
              <span className="text-fg-faint">{key}:</span>{" "}
              {String(value).slice(0, 28)}
            </span>
          ))}
        </div>
      )}
      {tool.result && (
        <div className="mt-[3px] font-mono text-[9.5px] text-fg-muted">
          {"→"} {tool.result}
        </div>
      )}
      {tool.status === "running" && (
        <div className="mt-1.5 h-[2px] overflow-hidden rounded-full bg-panel-3">
          <div
            className="h-full w-[60%] animate-nle-shimmer rounded-full"
            style={{
              background:
                "linear-gradient(90deg, var(--gen), var(--accent), var(--gen))",
              backgroundSize: "200% 100%",
            }}
          />
        </div>
      )}
    </div>
  );
}
