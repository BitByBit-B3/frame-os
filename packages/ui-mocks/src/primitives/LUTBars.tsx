import React from "react";
import { COLORS } from "@frameos/brand";

interface LUTBarsProps {
  channels?: number;
  shift: number;
}

export const LUTBars: React.FC<LUTBarsProps> = ({ channels = 12, shift }) => {
  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        gap: 4,
        padding: 12,
        background: "rgba(0,0,0,0.4)",
        borderRadius: 8,
      }}
    >
      {Array.from({ length: channels }).map((_, i) => {
        const t = i / channels;
        const offset = shift * 40 * (1 - Math.abs(0.5 - t) * 2);
        return (
          <div
            key={i}
            style={{
              width: 120,
              height: 4,
              background: `linear-gradient(90deg, ${COLORS.muted}, ${COLORS.accent})`,
              borderRadius: 2,
              transform: `translateX(${offset}px)`,
            }}
          />
        );
      })}
    </div>
  );
};
