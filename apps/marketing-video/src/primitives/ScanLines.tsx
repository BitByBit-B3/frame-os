import React from "react";

interface ScanLinesProps {
  opacity?: number;
}

export const ScanLines: React.FC<ScanLinesProps> = ({ opacity = 0.08 }) => {
  return (
    <div
      style={{
        position: "absolute",
        inset: 0,
        pointerEvents: "none",
        backgroundImage:
          "repeating-linear-gradient(to bottom, rgba(255,255,255,0.2) 0px, rgba(255,255,255,0.2) 1px, transparent 1px, transparent 3px)",
        opacity,
        mixBlendMode: "screen",
      }}
    />
  );
};
