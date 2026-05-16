import React from "react";
import { spring, useCurrentFrame, useVideoConfig } from "remotion";
import { SPRING_ARRIVE } from "@frameos/brand";

interface CameraPushProps {
  from: number;
  to: number;
  startFrame?: number;
  yDrift?: number;
  children: React.ReactNode;
}

export const CameraPush: React.FC<CameraPushProps> = ({
  from,
  to,
  startFrame = 0,
  yDrift = 0,
  children,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const progress = spring({
    frame: frame - startFrame,
    fps,
    config: SPRING_ARRIVE,
  });
  const scale = from + (to - from) * progress;
  const y = yDrift * progress;
  return (
    <div
      style={{
        width: "100%",
        height: "100%",
        transform: `scale(${scale}) translate3d(0, ${y}px, 0)`,
        transformOrigin: "center center",
      }}
    >
      {children}
    </div>
  );
};
