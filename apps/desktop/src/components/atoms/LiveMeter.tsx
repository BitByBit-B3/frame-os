import { useEffect, useState } from "react";

interface LiveMeterProps {
  width?: number;
  height?: number;
  seed?: number;
}

const SEGMENT_COUNT = 16;

export function LiveMeter({ width = 70, height = 8, seed = 0 }: LiveMeterProps) {
  const [tick, setTick] = useState(0);

  useEffect(() => {
    const id = window.setInterval(() => setTick((t) => t + 1), 80);
    return () => window.clearInterval(id);
  }, []);

  const value = Math.abs(
    Math.sin((tick + seed) * 0.7) * 0.5 + Math.sin((tick + seed) * 0.31) * 0.3,
  );

  return (
    <div style={{ width, height }} className="flex gap-px">
      {Array.from({ length: SEGMENT_COUNT }).map((_, index) => {
        const ratio = index / SEGMENT_COUNT;
        const on = ratio < value;
        const color =
          ratio > 0.85
            ? "var(--meter-red)"
            : ratio > 0.7
              ? "var(--meter-yellow)"
              : "var(--meter-green)";
        return (
          <div
            key={index}
            style={{
              flex: 1,
              background: on ? color : "rgba(255,255,255,0.06)",
            }}
          />
        );
      })}
    </div>
  );
}
