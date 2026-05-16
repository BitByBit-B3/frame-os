import { useRef } from "react";
import { ClipThumb } from "@/components/atoms/ClipThumb";
import type { Clip } from "@/types/timeline";

interface TimelineMinimapProps {
  total: number;
  viewport: readonly [number, number];
  setViewport: (next: readonly [number, number]) => void;
  headerWidth: number;
  clips: readonly Clip[];
}

export function TimelineMinimap({
  total,
  viewport,
  setViewport,
  headerWidth,
  clips,
}: TimelineMinimapProps) {
  const ref = useRef<HTMLDivElement>(null);
  const span = viewport[1] - viewport[0];

  function moveTo(clientX: number) {
    const el = ref.current;
    if (!el || total <= 0) return;
    const rect = el.getBoundingClientRect();
    const center = (clientX - rect.left) / rect.width;
    const half = span / 2;
    const start = Math.max(0, Math.min(1 - span, center - half));
    setViewport([start, start + span] as const);
  }

  return (
    <div className="flex h-6 shrink-0 border-t border-hairline bg-panel">
      <div
        className="flex items-center justify-center border-r border-hairline"
        style={{ width: headerWidth }}
      >
        <span className="text-[9px] font-semibold uppercase tracking-wider text-fg-subtle">
          Overview
        </span>
      </div>
      <div
        ref={ref}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          moveTo(e.clientX);
        }}
        onPointerMove={(e) => {
          if (e.buttons === 1) moveTo(e.clientX);
        }}
        className="relative flex-1 bg-timeline p-0.5"
      >
        <div className="absolute inset-y-1 left-0 right-0 flex">
          {clips.map((c, i) => {
            const w = total > 0 ? ((c.out - c.in) / total) * 100 : 0;
            return (
              <ClipThumb
                key={c.id}
                palette={i}
                style={{ width: `${w}%`, marginRight: 1 }}
              />
            );
          })}
        </div>
        <div
          className="pointer-events-none absolute inset-y-0 cursor-grab"
          style={{
            left: `${viewport[0] * 100}%`,
            width: `${span * 100}%`,
            boxShadow: "inset 0 0 0 1.5px var(--accent)",
            background: "rgba(74,158,255,0.08)",
          }}
        />
      </div>
    </div>
  );
}
