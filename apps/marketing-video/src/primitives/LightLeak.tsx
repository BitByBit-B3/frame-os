import React from "react";
import { useCurrentFrame } from "remotion";

interface LightLeakProps {
  intensity?: number;
  speed?: number;
}

export const LightLeak: React.FC<LightLeakProps> = ({
  intensity = 0.5,
  speed = 0.6,
}) => {
  const frame = useCurrentFrame();
  const t = (frame / 30) * speed;
  const driftA = Math.sin(t * 0.4) * 18 + 50;
  const driftB = Math.cos(t * 0.5) * 24 + 50;
  const driftC = Math.sin(t * 0.3 + 1.5) * 22 + 50;

  return (
    <div
      style={{
        position: "absolute",
        inset: 0,
        pointerEvents: "none",
        mixBlendMode: "screen",
      }}
    >
      <div
        style={{
          position: "absolute",
          inset: 0,
          background: `radial-gradient(ellipse 40% 30% at ${driftA}% ${driftB}%, rgba(244,114,182,${0.35 * intensity}) 0%, transparent 60%)`,
          filter: "blur(40px)",
        }}
      />
      <div
        style={{
          position: "absolute",
          inset: 0,
          background: `radial-gradient(ellipse 35% 25% at ${driftC}% ${100 - driftA}%, rgba(56,189,248,${0.22 * intensity}) 0%, transparent 65%)`,
          filter: "blur(50px)",
        }}
      />
      <div
        style={{
          position: "absolute",
          inset: 0,
          background: `radial-gradient(ellipse 50% 40% at ${100 - driftB}% ${driftC}%, rgba(196,132,252,${0.28 * intensity}) 0%, transparent 65%)`,
          filter: "blur(60px)",
        }}
      />
    </div>
  );
};
