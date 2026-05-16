import React from "react";
import { useCurrentFrame } from "remotion";

interface ImpactFlashProps {
  startFrame: number;
  durationFrames?: number;
  peakAlpha?: number;
  color?: string;
  decay?: number;
}

export const ImpactFlash: React.FC<ImpactFlashProps> = ({
  startFrame,
  durationFrames = 10,
  peakAlpha = 0.9,
  color = "255,255,255",
  decay = 3.2,
}) => {
  const frame = useCurrentFrame();
  const local = frame - startFrame;
  if (local < 0 || local > durationFrames) return null;
  const t = local / durationFrames;
  const alpha = peakAlpha * Math.exp(-decay * t);
  return (
    <div
      style={{
        position: "absolute",
        inset: 0,
        background: `radial-gradient(ellipse 70% 50% at 50% 50%, rgba(${color},${alpha}) 0%, rgba(${color},${alpha * 0.4}) 30%, transparent 70%)`,
        pointerEvents: "none",
        mixBlendMode: "screen",
      }}
    />
  );
};
