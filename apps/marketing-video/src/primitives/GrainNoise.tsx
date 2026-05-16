import React from "react";
import { useCurrentFrame } from "remotion";

interface GrainNoiseProps {
  opacity?: number;
}

export const GrainNoise: React.FC<GrainNoiseProps> = ({ opacity = 0.08 }) => {
  const frame = useCurrentFrame();
  return (
    <svg
      style={{
        position: "absolute",
        inset: 0,
        width: "100%",
        height: "100%",
        pointerEvents: "none",
        opacity,
        mixBlendMode: "overlay",
      }}
    >
      <filter id="grain-noise">
        <feTurbulence
          type="fractalNoise"
          baseFrequency="1.4"
          numOctaves={2}
          seed={frame % 32}
        />
        <feColorMatrix
          values="0 0 0 0 1
                  0 0 0 0 1
                  0 0 0 0 1
                  0 0 0 0.6 0"
        />
      </filter>
      <rect width="100%" height="100%" filter="url(#grain-noise)" />
    </svg>
  );
};
