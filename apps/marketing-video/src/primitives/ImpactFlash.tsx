import React from "react";
import { useCurrentFrame } from "remotion";

interface ImpactFlashProps {
  startFrame: number;
  durationFrames?: number;
  peakAlpha?: number;
  color?: string;
}

export const ImpactFlash: React.FC<ImpactFlashProps> = ({
  startFrame,
  durationFrames = 6,
  peakAlpha = 0.9,
  color = "255,255,255",
}) => {
  const frame = useCurrentFrame();
  const local = frame - startFrame;
  if (local < 0 || local > durationFrames) return null;
  const t = local / durationFrames;
  const alpha = peakAlpha * (1 - t * t);
  return (
    <div
      style={{
        position: "absolute",
        inset: 0,
        background: `rgba(${color},${alpha})`,
        pointerEvents: "none",
        mixBlendMode: "screen",
      }}
    />
  );
};
