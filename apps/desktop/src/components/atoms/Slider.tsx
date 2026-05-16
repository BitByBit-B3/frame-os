import { useRef } from "react";

interface SliderProps {
  value: number;
  min?: number;
  max?: number;
  onChange?: (next: number) => void;
  bipolar?: boolean;
  showVal?: boolean;
  unit?: string;
}

export function Slider({
  value,
  min = 0,
  max = 100,
  onChange,
  bipolar,
  showVal = true,
  unit = "",
}: SliderProps) {
  const trackRef = useRef<HTMLDivElement | null>(null);
  const pct = ((value - min) / (max - min)) * 100;

  const handleDrag = (clientX: number) => {
    const el = trackRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const next = Math.round(min + ((clientX - rect.left) / rect.width) * (max - min));
    onChange?.(Math.max(min, Math.min(max, next)));
  };

  return (
    <div className="flex items-center gap-2 text-[10.5px]">
      <div
        ref={trackRef}
        className="relative h-[2px] flex-1 cursor-pointer rounded-full bg-panel-3"
        onPointerDown={(event) => {
          event.currentTarget.setPointerCapture(event.pointerId);
          handleDrag(event.clientX);
        }}
        onPointerMove={(event) => {
          if (event.buttons) handleDrag(event.clientX);
        }}
      >
        {bipolar ? (
          <>
            <div
              style={{
                left: pct >= 50 ? "50%" : `${pct}%`,
                right: pct >= 50 ? `${100 - pct}%` : "50%",
              }}
              className="absolute inset-y-0 rounded-full bg-accent"
            />
            <div className="absolute left-1/2 top-1/2 h-1.5 w-[2px] -translate-x-1/2 -translate-y-1/2 bg-fg-faint" />
          </>
        ) : (
          <div style={{ width: `${pct}%` }} className="absolute inset-y-0 left-0 rounded-full bg-accent" />
        )}
        <div
          style={{ left: `${pct}%` }}
          className="absolute top-1/2 size-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-fg-strong shadow-[0_0_0_2px_var(--bg-panel)]"
        />
      </div>
      {showVal && (
        <span className="w-10 text-right font-mono text-fg-muted">
          {value}
          {unit}
        </span>
      )}
    </div>
  );
}
