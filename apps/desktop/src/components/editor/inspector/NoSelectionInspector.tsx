import { Sparkles } from "lucide-react";
import { useEditorStore } from "@/stores/editor-store";
import { Switch } from "@/components/atoms/Switch";
import { Section } from "./Section";
import { fmtTime } from "@/lib/time";

interface StatProps {
  label: string;
  value: string;
}

function Stat({ label, value }: StatProps) {
  return (
    <div className="border border-hairline bg-panel-2 px-2 py-1.5">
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

const SAMPLE_MARKERS: ReadonlyArray<{
  id: string;
  name: string;
  frame: number;
  color: "blue" | "green" | "yellow" | "purple";
}> = [
  { id: "m1", name: "Hook start", frame: 0, color: "blue" },
  { id: "m2", name: "Key moment", frame: 32, color: "green" },
  { id: "m3", name: "B-roll cue", frame: 78, color: "purple" },
  { id: "m4", name: "Outro", frame: 142, color: "yellow" },
];

const MARKER_COLOR = {
  blue: "var(--accent)",
  green: "var(--success)",
  yellow: "var(--warning)",
  purple: "var(--gen)",
} as const;

export function NoSelectionInspector() {
  const project = useEditorStore((s) => s.project);
  const assets = useEditorStore((s) => s.assets);
  const timeline = useEditorStore((s) => s.timeline);

  const clipCount =
    timeline?.tracks.reduce((acc, t) => acc + (t.clips?.length ?? 0), 0) ?? 0;
  const trackCount = timeline?.tracks.length ?? 0;
  const markerCount = timeline?.metadata.markers?.length ?? SAMPLE_MARKERS.length;
  const duration = timeline?.duration ?? 0;
  const projectName = project?.name ?? "untitled project";

  const markers =
    timeline?.metadata.markers && timeline.metadata.markers.length > 0
      ? timeline.metadata.markers.slice(0, 4).map((m, i) => ({
          id: `m${i}`,
          name: m.name,
          frame: m.frame,
          color: (m.color === "red" ? "yellow" : m.color ?? "blue") as
            | "blue"
            | "green"
            | "yellow"
            | "purple",
        }))
      : SAMPLE_MARKERS;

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
        className="flex w-full items-center justify-center gap-1.5 rounded-sm bg-accent px-3 py-1.5 text-[11px] font-semibold text-accent-fg hover:bg-accent-hover"
      >
        <Sparkles className="size-3" />
        Auto-edit
      </button>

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
        <Row label="Horizontal">
          <span className="rounded-sm bg-accent-soft px-1.5 py-0.5 text-[9.5px] font-medium uppercase tracking-wide text-accent">
            active
          </span>
        </Row>
        <Row label="Vertical 9:16">
          <Switch on size="sm" />
        </Row>
        <Row label="Square 1:1">
          <Switch on={false} size="sm" />
        </Row>
      </Section>

      <Section title="Markers" defaultOpen={false}>
        {markers.map((m) => (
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
        ))}
      </Section>
    </div>
  );
}
