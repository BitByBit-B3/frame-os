import { useRef } from "react";
import { fmtTime } from "@/lib/time";
import type { TimelineMarker } from "@/types/timeline";

const MARKER_COLOR: Record<NonNullable<TimelineMarker["color"]>, string> = {
  blue: "var(--accent)",
  green: "var(--success)",
  yellow: "var(--warning)",
  purple: "var(--gen)",
  red: "var(--danger)",
};

interface TimelineRulerProps {
  total: number;
  viewport: readonly [number, number];
  playhead: number;
  headerWidth: number;
  onScrub: (seconds: number) => void;
  retention?: readonly number[];
  heatmap?: readonly number[];
  markers?: readonly TimelineMarker[];
}

export function TimelineRuler({
  total,
  viewport,
  playhead,
  headerWidth,
  onScrub,
  retention,
  heatmap,
  markers,
}: TimelineRulerProps) {
  const rulerRef = useRef<HTMLDivElement>(null);
  const hasOverlay = (retention && retention.length > 0) || (heatmap && heatmap.length > 0);
  const rulerHeight = hasOverlay ? 36 : 24;
  const span = viewport[1] - viewport[0];
  const phRatio = span > 0 ? (playhead / total - viewport[0]) / span : 0;

  function handleScrub(clientX: number) {
    const el = rulerRef.current;
    if (!el || total <= 0) return;
    const rect = el.getBoundingClientRect();
    const x = (clientX - rect.left) / rect.width;
    const t = (viewport[0] + x * span) * total;
    onScrub(Math.max(0, Math.min(total, t)));
  }

  return (
    <div className="flex shrink-0 bg-panel">
      <div
        className="flex items-center border-b border-r border-hairline px-2 font-mono text-[9.5px] font-semibold uppercase tracking-wider text-fg-subtle"
        style={{ width: headerWidth, height: rulerHeight }}
      >
        <span>00:00:00:00</span>
      </div>
      <div
        ref={rulerRef}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          handleScrub(e.clientX);
        }}
        onPointerMove={(e) => {
          if (e.buttons === 1) handleScrub(e.clientX);
        }}
        className="relative flex-1 cursor-col-resize select-none border-b border-hairline bg-panel"
        style={{ height: rulerHeight }}
      >
        <Ticks total={total} viewport={viewport} height={rulerHeight} />

        {retention && retention.length > 0 && <Retention data={retention} />}
        {heatmap && heatmap.length > 0 && <Heatmap data={heatmap} />}

        {markers?.map((m) => {
          const x = (m.frame / total - viewport[0]) / span;
          if (x < 0 || x > 1) return null;
          const col = MARKER_COLOR[m.color ?? "blue"];
          return (
            <div
              key={`${m.frame}-${m.name}`}
              title={m.name}
              className="absolute top-0.5"
              style={{
                left: `${x * 100}%`,
                width: 0,
                height: 0,
                borderLeft: "4px solid transparent",
                borderRight: "4px solid transparent",
                borderTop: `5px solid ${col}`,
              }}
            />
          );
        })}

        {phRatio >= 0 && phRatio <= 1 && (
          <div
            className="pointer-events-none absolute z-[5] w-px bg-accent"
            style={{ left: `${phRatio * 100}%`, top: 0, bottom: -8 }}
          >
            <div
              className="absolute -left-[7px] -top-px"
              style={{
                width: 0,
                height: 0,
                borderLeft: "7px solid transparent",
                borderRight: "7px solid transparent",
                borderTop: "9px solid var(--accent)",
              }}
            />
          </div>
        )}
      </div>
    </div>
  );
}

interface TicksProps {
  total: number;
  viewport: readonly [number, number];
  height: number;
}

function Ticks({ total, viewport, height }: TicksProps) {
  if (total <= 0) return null;
  const visibleStart = viewport[0] * total;
  const visibleEnd = viewport[1] * total;
  const span = visibleEnd - visibleStart;
  const interval = span > 600 ? 60 : span > 120 ? 30 : span > 30 ? 10 : 5;
  const minorInterval = interval / 5;
  const out: React.ReactNode[] = [];
  for (let t = 0; t <= total; t += minorInterval) {
    if (t < visibleStart || t > visibleEnd) continue;
    const x = (t / total - viewport[0]) / (viewport[1] - viewport[0]);
    const isMajor = Math.abs(t / interval - Math.round(t / interval)) < 0.01;
    out.push(
      <div
        key={t}
        className="absolute top-0 bottom-0"
        style={{ left: `${x * 100}%` }}
      >
        <div
          className="absolute bottom-0 w-px bg-fg-faint"
          style={{ height: isMajor ? 6 : 3, opacity: isMajor ? 0.6 : 0.3 }}
        />
        {isMajor && (
          <span
            className="absolute left-1 font-mono text-[9px] tracking-tight text-fg-muted"
            style={{ bottom: height - 16 }}
          >
            {fmtTime(t)}
          </span>
        )}
      </div>,
    );
  }
  return <>{out}</>;
}

function Retention({ data }: { data: readonly number[] }) {
  const w = 100;
  const h = 12;
  if (data.length < 2) return null;
  const points = data
    .map((v, i) => {
      const x = (i / (data.length - 1)) * w;
      const y = h - v * h;
      return `${x},${y}`;
    })
    .join(" ");
  return (
    <svg
      viewBox={`0 0 ${w} ${h}`}
      preserveAspectRatio="none"
      className="pointer-events-none absolute left-0 right-0 top-0 h-3 w-full opacity-70"
    >
      <defs>
        <linearGradient id="retGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#4ec07a" stopOpacity="0.7" />
          <stop offset="100%" stopColor="#4ec07a" stopOpacity="0.05" />
        </linearGradient>
      </defs>
      <polygon points={`0,${h} ${points} ${w},${h}`} fill="url(#retGrad)" />
      <polyline points={points} fill="none" stroke="#4ec07a" strokeWidth="0.4" />
    </svg>
  );
}

function Heatmap({ data }: { data: readonly number[] }) {
  return (
    <div className="pointer-events-none absolute bottom-0 left-0 right-0 flex h-1">
      {data.map((v, i) => {
        const bg =
          v > 0.3
            ? "#4ec07a"
            : v > 0
              ? "rgba(78, 192, 122, 0.5)"
              : v > -0.3
                ? "rgba(230, 162, 60, 0.7)"
                : "rgba(225, 96, 96, 0.8)";
        return (
          <div
            key={i}
            className="flex-1"
            style={{
              background: bg,
              opacity: Math.min(1, 0.4 + Math.abs(v)),
            }}
          />
        );
      })}
    </div>
  );
}
