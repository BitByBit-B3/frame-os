import React from "react";
import { COLORS, TYPE } from "@frameos/brand";
import type { CaptionBlock } from "./types";

interface FrameOSCaptionsProps {
  captions: CaptionBlock[];
  viewportMs: number;
}

export const FrameOSCaptions: React.FC<FrameOSCaptionsProps> = ({
  captions,
  viewportMs,
}) => {
  return (
    <div style={{ position: "relative", width: "100%", height: 36 }}>
      {captions.map((c) => {
        const leftPct = (c.startMs / viewportMs) * 100;
        const widthPct = (c.durationMs / viewportMs) * 100;
        return (
          <div
            key={c.id}
            data-highlighted={c.highlighted ? "true" : "false"}
            style={{
              position: "absolute",
              left: `${leftPct}%`,
              width: `${widthPct}%`,
              height: 28,
              padding: "0 8px",
              borderRadius: 4,
              background: c.highlighted
                ? COLORS.accent
                : "rgba(255,255,255,0.06)",
              color: c.highlighted ? "#fff" : COLORS.fg,
              fontFamily: TYPE.mono.family,
              fontSize: 12,
              display: "flex",
              alignItems: "center",
              overflow: "hidden",
              whiteSpace: "nowrap",
              textOverflow: "ellipsis",
              boxShadow: c.highlighted ? `0 0 10px ${COLORS.accentGlow}` : "none",
            }}
          >
            {c.text}
          </div>
        );
      })}
    </div>
  );
};
