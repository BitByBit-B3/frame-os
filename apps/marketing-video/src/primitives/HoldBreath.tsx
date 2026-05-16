import React from "react";
import { useCurrentFrame } from "remotion";

interface HoldBreathProps {
  amplitude?: number;
  speed?: number;
  children: React.ReactNode;
}

export const HoldBreath: React.FC<HoldBreathProps> = ({
  amplitude = 0.005,
  speed = 0.07,
  children,
}) => {
  const frame = useCurrentFrame();
  const scale = 1 + Math.sin(frame * speed) * amplitude;
  const drift = Math.sin(frame * speed * 0.7) * amplitude * 8;
  return (
    <div
      style={{
        width: "100%",
        height: "100%",
        position: "absolute",
        inset: 0,
        transform: `translate3d(0, ${drift}px, 0) scale(${scale})`,
        willChange: "transform",
      }}
    >
      {children}
    </div>
  );
};
