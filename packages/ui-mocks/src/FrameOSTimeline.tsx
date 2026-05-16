import React from "react";
import { COLORS, TYPE } from "@frameos/brand";
import type { Clip } from "./types";

interface FrameOSTimelineProps {
  clips: Clip[];
  playheadMs: number;
  viewportMs: number;
}

export const FrameOSTimeline: React.FC<FrameOSTimelineProps> = ({
  clips,
  playheadMs,
  viewportMs,
}) => {
  return (
    <div
      style={{
        position: "relative",
        width: "100%",
        height: 140,
        background: "rgba(12,12,16,0.85)",
        borderTop: "1px solid rgba(255,255,255,0.06)",
        backdropFilter: "blur(20px)",
        padding: "20px 24px",
        boxSizing: "border-box",
        fontFamily: TYPE.mono.family,
        color: COLORS.muted,
      }}
    >
      <div style={{ position: "relative", height: 80 }}>
        {clips.map((c) => {
          const leftPct = (c.startMs / viewportMs) * 100;
          const widthPct = (c.durationMs / viewportMs) * 100;
          return (
            <div
              key={c.id}
              data-clip
              style={{
                position: "absolute",
                left: `${leftPct}%`,
                top: 0,
                width: `${widthPct}%`,
                height: 64,
                borderRadius: 4,
                background: `linear-gradient(135deg, hsl(${c.thumbnailHue ?? 220} 50% 28%), hsl(${((c.thumbnailHue ?? 220) + 40) % 360} 50% 18%))`,
                border: "1px solid rgba(255,255,255,0.08)",
              }}
            />
          );
        })}
        <div
          data-playhead
          style={{
            position: "absolute",
            left: `${(playheadMs / viewportMs) * 100}%`,
            top: -8,
            width: 2,
            height: 88,
            background: COLORS.accent,
            boxShadow: `0 0 12px ${COLORS.accentGlow}`,
          }}
        />
      </div>
      <div style={{ fontSize: 11, marginTop: 8, letterSpacing: "0.06em" }}>
        {Math.floor(playheadMs / 1000).toString().padStart(2, "0")}
        :
        {Math.floor((playheadMs % 1000) / 10).toString().padStart(2, "0")}
      </div>
    </div>
  );
};
