import React from "react";
import { spring, useCurrentFrame, useVideoConfig } from "remotion";

interface PerspectiveCardProps {
  startFrame?: number;
  rotateY?: number;
  rotateX?: number;
  perspective?: number;
  driftAmount?: number;
  children: React.ReactNode;
  style?: React.CSSProperties;
}

export const PerspectiveCard: React.FC<PerspectiveCardProps> = ({
  startFrame = 0,
  rotateY = 10,
  rotateX = 4,
  perspective = 1800,
  driftAmount = 0.6,
  children,
  style,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const local = Math.max(0, frame - startFrame);
  const spr = spring({
    frame: local,
    fps,
    config: { damping: 20, stiffness: 110, mass: 0.7 },
  });
  const drift = Math.sin(frame / 80) * driftAmount;
  const ry = rotateY * spr + drift;
  const rx = rotateX * spr;
  const scale = 0.95 + 0.05 * spr;
  return (
    <div
      style={{
        perspective: `${perspective}px`,
        transformStyle: "preserve-3d",
        ...style,
      }}
    >
      <div
        style={{
          transform: `rotateY(${ry}deg) rotateX(${rx}deg) scale(${scale})`,
          transformStyle: "preserve-3d",
          opacity: spr,
          willChange: "transform, opacity",
        }}
      >
        {children}
      </div>
    </div>
  );
};
