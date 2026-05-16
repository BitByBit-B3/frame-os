import { useMemo } from "react";

type WaveformKind = "speech" | "music" | "sfx" | "noise";

interface WaveformProps {
  kind?: WaveformKind;
  width?: number;
  height?: number;
  color?: string;
  ducked?: boolean;
  dim?: boolean;
}

export function Waveform({
  kind = "speech",
  width = 200,
  height = 40,
  color,
  ducked,
  dim,
}: WaveformProps) {
  const bars = useMemo(() => {
    const count = Math.floor(width / 2);
    const out: number[] = [];
    let seed = 1;
    for (let i = 0; i < count; i++) {
      seed = (seed * 9301 + 49297) % 233280;
      const r = seed / 233280;
      let v: number;
      if (kind === "speech") {
        v = 0.15 + r * 0.6 + 0.18 * Math.sin(i / 6) + 0.1 * Math.sin(i / 2.3);
      } else if (kind === "music") {
        v = 0.35 + 0.4 * Math.abs(Math.sin(i / 8)) + r * 0.18 + 0.1 * Math.sin(i / 2);
      } else if (kind === "sfx") {
        v = i < 4 ? 0.92 : 0.05 + r * 0.12;
      } else {
        v = r;
      }
      out.push(Math.min(1, Math.max(0.04, v)));
    }
    return out;
  }, [kind, width]);

  const stroke =
    color ?? (kind === "music" ? "rgba(74, 158, 255, 0.55)" : "rgba(78, 192, 122, 0.6)");

  return (
    <svg
      width={width}
      height={height}
      style={{ display: "block", opacity: dim ? 0.4 : 1 }}
    >
      {bars.map((value, index) => {
        const h = value * height * 0.86;
        const ducking =
          ducked && index > bars.length * 0.15 && index < bars.length * 0.65;
        return (
          <rect
            key={index}
            x={index * 2}
            y={(height - h) / 2}
            width={1.3}
            height={h}
            fill={ducking ? "rgba(255,255,255,0.28)" : stroke}
          />
        );
      })}
      <line
        x1={0}
        y1={height / 2}
        x2={width}
        y2={height / 2}
        stroke="rgba(255,255,255,0.05)"
        strokeWidth="0.5"
      />
    </svg>
  );
}
