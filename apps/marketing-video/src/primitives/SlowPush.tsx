import React from "react";
import { interpolate, useCurrentFrame, useVideoConfig, Easing } from "remotion";

interface SlowPushProps {
  from?: number;
  to?: number;
  durationSeconds?: number;
  children: React.ReactNode;
}

export const SlowPush: React.FC<SlowPushProps> = ({
  from = 1.0,
  to = 1.04,
  durationSeconds,
  children,
}) => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();
  const endFrame = durationSeconds ? durationSeconds * fps : durationInFrames;
  const scale = interpolate(frame, [0, endFrame], [from, to], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.inOut(Easing.cubic),
  });
  return (
    <div
      style={{
        width: "100%",
        height: "100%",
        transform: `scale(${scale})`,
        transformOrigin: "center center",
      }}
    >
      {children}
    </div>
  );
};
