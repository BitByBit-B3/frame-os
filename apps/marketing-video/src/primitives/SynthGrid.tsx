import React from "react";
import { useCurrentFrame, useVideoConfig } from "remotion";
import { COLORS } from "@frameos/brand";

interface SynthGridProps {
  hue?: string;
  intensity?: number;
  speed?: number;
}

export const SynthGrid: React.FC<SynthGridProps> = ({
  hue = COLORS.accent,
  intensity = 1,
  speed = 1,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const offset = ((frame * speed) / fps) * 80;
  return (
    <div
      style={{
        position: "absolute",
        bottom: 0,
        left: "-50%",
        width: "200%",
        height: "62%",
        perspective: "560px",
        perspectiveOrigin: "50% 0%",
        pointerEvents: "none",
      }}
    >
      <div
        style={{
          position: "absolute",
          inset: 0,
          transform: "rotateX(62deg) translateZ(0)",
          transformOrigin: "50% 0%",
          backgroundImage: `
            linear-gradient(${hue} 1px, transparent 1px),
            linear-gradient(90deg, ${hue} 1px, transparent 1px)
          `,
          backgroundSize: "80px 80px, 80px 80px",
          backgroundPosition: `0 ${offset}px, 0 ${offset}px`,
          opacity: 0.55 * intensity,
          maskImage:
            "linear-gradient(to bottom, transparent 0%, black 30%, black 90%, transparent 100%)",
          WebkitMaskImage:
            "linear-gradient(to bottom, transparent 0%, black 30%, black 90%, transparent 100%)",
        }}
      />
      <div
        style={{
          position: "absolute",
          inset: 0,
          background: `radial-gradient(ellipse at 50% 0%, ${COLORS.accentGlow} 0%, transparent 65%)`,
          opacity: 0.7 * intensity,
        }}
      />
    </div>
  );
};
