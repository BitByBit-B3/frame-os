import React from "react";
import { useCurrentFrame, useVideoConfig } from "remotion";

interface IntelligenceBackdropProps {
  intensity?: number;
}

export const IntelligenceBackdrop: React.FC<IntelligenceBackdropProps> = ({
  intensity = 1,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const seconds = frame / fps;

  const driftA = Math.sin(seconds * 0.18) * 18 + 50;
  const driftB = Math.cos(seconds * 0.22) * 22 + 50;
  const driftC = Math.sin(seconds * 0.14 + 1.4) * 25 + 50;
  const driftD = Math.cos(seconds * 0.2 + 2.6) * 20 + 50;
  const hueShift = (seconds * 6) % 360;

  return (
    <div
      style={{
        position: "absolute",
        inset: 0,
        background: "#06070b",
      }}
    >
      <div
        style={{
          position: "absolute",
          inset: 0,
          background: `
            radial-gradient(ellipse 60% 50% at ${driftA}% ${driftB}%, rgba(196, 132, 252, ${0.42 * intensity}) 0%, transparent 55%),
            radial-gradient(ellipse 55% 45% at ${driftC}% ${driftD}%, rgba(248, 113, 181, ${0.32 * intensity}) 0%, transparent 60%),
            radial-gradient(ellipse 50% 65% at ${100 - driftA}% ${driftC}%, rgba(99, 102, 241, ${0.35 * intensity}) 0%, transparent 60%),
            radial-gradient(ellipse 70% 50% at ${driftB}% ${100 - driftD}%, rgba(56, 189, 248, ${0.18 * intensity}) 0%, transparent 65%)
          `,
          filter: `hue-rotate(${hueShift * 0.15}deg) saturate(1.15)`,
        }}
      />
      <div
        style={{
          position: "absolute",
          inset: 0,
          background:
            "radial-gradient(ellipse 90% 80% at 50% 50%, transparent 30%, rgba(6,7,11,0.55) 80%, rgba(6,7,11,0.85) 100%)",
        }}
      />
    </div>
  );
};
