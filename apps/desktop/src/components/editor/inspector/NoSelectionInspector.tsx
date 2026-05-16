import { useState } from "react";
import { Sparkles, Loader2 } from "lucide-react";
import { apiClient } from "@/lib/api";
import { useEditorStore } from "@/stores/editor-store";
import { Switch } from "@/components/atoms/Switch";
import { Section } from "./Section";
import { fmtTime } from "@/lib/time";
import type { Timeline } from "@/types/timeline";

interface StatProps {
  label: string;
  value: string;
}

function Stat({ label, value }: StatProps) {
  return (
    <div className="rounded-sm bg-panel-2 px-2 py-1.5">
      <div className="text-[9px] font-semibold uppercase tracking-[0.06em] text-fg-subtle">
        {label}
      </div>
      <div className="mt-0.5 font-mono text-sm font-semibold">{value}</div>
    </div>
  );
}

interface RowProps {
  label: string;
  children: React.ReactNode;
}

function Row({ label, children }: RowProps) {
  return (
    <div className="flex items-center justify-between gap-3 py-1 text-[11px]">
      <span className="text-fg-muted">{label}</span>
      <div className="flex min-w-0 justify-end">{children}</div>
    </div>
  );
}

const MARKER_COLOR = {
  blue: "var(--accent)",
  green: "var(--success)",
  yellow: "var(--warning)",
  purple: "var(--gen)",
} as const;

type MarkerColor = keyof typeof MARKER_COLOR;

export function NoSelectionInspector() {
  const project = useEditorStore((s) => s.project);
  const assets = useEditorStore((s) => s.assets);
  const timeline = useEditorStore((s) => s.timeline);
  const activeAssetId = useEditorStore((s) => s.activeAssetId);
  const setTimeline = useEditorStore((s) => s.setTimeline);
  const isAutoEditing = useEditorStore((s) => s.isAutoEditing);
  const setAutoEditing = useEditorStore((s) => s.setAutoEditing);
  const updateProject = useEditorStore((s) => s.updateProject);
  const [autoEditError, setAutoEditError] = useState<string | null>(null);

  const aspect = project?.targetAspect ?? "16:9";

  function setAspect(next: string) {
    if (!project) return;
    updateProject(project.id, { targetAspect: next });
  }

  async function runAutoEdit() {
    if (!activeAssetId || isAutoEditing) return;
    setAutoEditError(null);
    setAutoEditing(true);
    try {
      const aspect = project?.targetAspect ?? "16:9";
      const goal =
        aspect === "9:16"
          ? "make a punchy 60s vertical short with captions"
          : "make a punchy short with captions";
      const response = await apiClient.autoEdit(activeAssetId, goal);
      setTimeline(response.timeline as unknown as Timeline);
    } catch (err) {
      setAutoEditError(err instanceof Error ? err.message : String(err));
    } finally {
      setAutoEditing(false);
    }
  }

  const clipCount =
    timeline?.tracks.reduce((acc, t) => acc + (t.clips?.length ?? 0), 0) ?? 0;
  const trackCount = timeline?.tracks.length ?? 0;
  const markerCount = timeline?.metadata.markers?.length ?? 0;
  const duration = timeline?.duration ?? 0;
  const projectName = project?.name ?? "untitled project";

  const markers = (timeline?.metadata.markers ?? []).slice(0, 6).map((m, i) => ({
    id: `m${i}`,
    name: m.name,
    frame: m.frame,
    color: (m.color === "red" ? "yellow" : (m.color ?? "blue")) as MarkerColor,
  }));

  return (
    <div className="flex flex-col gap-2.5">
      <div>
        <div className="text-[13px] font-semibold tracking-tight">{projectName}</div>
        <div className="mt-0.5 font-mono text-[10px] text-fg-muted">
          1920x1080 . 30fps . {fmtTime(duration)}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-1">
        <Stat label="Clips" value={String(clipCount)} />
        <Stat label="Tracks" value={String(trackCount)} />
        <Stat label="Markers" value={String(markerCount)} />
        <Stat label="Assets" value={String(assets.length)} />
      </div>

      <button
        type="button"
        onClick={() => void runAutoEdit()}
        disabled={!activeAssetId || isAutoEditing}
        className="flex h-5 w-full items-center justify-center gap-1 rounded-sm bg-accent px-1.5 text-[10.5px] font-medium text-white hover:bg-accent-hover disabled:cursor-not-allowed disabled:opacity-50"
      >
        {isAutoEditing ? (
          <Loader2 className="size-2.5 animate-spin" />
        ) : (
          <Sparkles className="size-2.5" />
        )}
        {isAutoEditing ? "Working..." : "Auto-edit"}
      </button>
      {autoEditError && (
        <div className="-mt-1.5 rounded-sm border border-danger/40 bg-[rgba(225,96,96,0.10)] px-1.5 py-1 text-[10px] text-danger">
          {autoEditError}
        </div>
      )}

      <Section title="Composition">
        <Row label="Resolution">
          <span className="font-mono text-[10.5px]">1920 x 1080</span>
        </Row>
        <Row label="Frame rate">
          <span className="font-mono text-[10.5px]">30 fps</span>
        </Row>
        <Row label="Aspect">
          <span className="text-[11px]">{project?.targetAspect ?? "16:9"}</span>
        </Row>
        <Row label="Background">
          <div className="size-3 border border-hairline bg-black" />
        </Row>
      </Section>

      <Section title="Variants">
        <Row label="Horizontal 16:9">
          <Switch
            on={aspect === "16:9"}
            size="sm"
            onChange={(next) => next && setAspect("16:9")}
          />
        </Row>
        <Row label="Vertical 9:16">
          <Switch
            on={aspect === "9:16"}
            size="sm"
            onChange={(next) => next && setAspect("9:16")}
          />
        </Row>
        <Row label="Square 1:1">
          <Switch
            on={aspect === "1:1"}
            size="sm"
            onChange={(next) => next && setAspect("1:1")}
          />
        </Row>
      </Section>

      <Section title="Markers" defaultOpen={false}>
        {markers.length === 0 ? (
          <div className="py-1 text-[10.5px] text-fg-muted">No markers in timeline</div>
        ) : (
          markers.map((m) => (
            <div
              key={m.id}
              className="flex items-center gap-1.5 py-0.5 text-[10.5px]"
            >
              <div
                className="size-2 rounded-full"
                style={{ background: MARKER_COLOR[m.color] }}
              />
              <span className="flex-1 text-fg-default">{m.name}</span>
              <span className="font-mono text-[10px] text-fg-muted">
                {fmtTime(m.frame)}
              </span>
            </div>
          ))
        )}
      </Section>
    </div>
  );
}
