import React from "react";
import { COLORS } from "@frameos/brand";

interface WaveformProps {
  bars: number;
  progress: number;
  height?: number;
}

export const Waveform: React.FC<WaveformProps> = ({
  bars,
  progress,
  height = 48,
}) => {
  const revealed = Math.round(bars * progress);
  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        gap: 3,
        height,
      }}
    >
      {Array.from({ length: bars }).map((_, i) => {
        const t = i / Math.max(1, bars - 1);
        const h =
          8 + Math.sin(t * Math.PI * 4) * 14 + Math.cos(t * Math.PI * 7) * 10;
        const visible = i < revealed;
        return (
          <span
            key={i}
            data-bar
            style={{
              width: 3,
              height: Math.abs(h) + 6,
              borderRadius: 2,
              background: COLORS.accent,
              opacity: visible ? 0.85 : 0,
            }}
          />
        );
      })}
    </div>
  );
};
