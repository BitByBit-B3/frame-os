import React from "react";
import { interpolate, random, useCurrentFrame } from "remotion";

interface ScreenShakeProps {
  triggerFrame: number;
  durationFrames?: number;
  amount?: number;
  children: React.ReactNode;
}

export const ScreenShake: React.FC<ScreenShakeProps> = ({
  triggerFrame,
  durationFrames = 18,
  amount = 14,
  children,
}) => {
  const frame = useCurrentFrame();
  const local = frame - triggerFrame;
  const decay = interpolate(local, [0, durationFrames], [1, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const dx = (random(`sx${frame}`) - 0.5) * amount * decay;
  const dy = (random(`sy${frame}`) - 0.5) * amount * decay;
  return (
    <div
      style={{
        position: "absolute",
        inset: 0,
        transform: `translate3d(${dx}px, ${dy}px, 0)`,
      }}
    >
      {children}
    </div>
  );
};
