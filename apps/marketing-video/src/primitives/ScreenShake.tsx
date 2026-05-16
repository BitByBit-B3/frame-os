import React from "react";
import { random, useCurrentFrame } from "remotion";

interface ScreenShakeProps {
  triggerFrame: number;
  durationFrames?: number;
  amount?: number;
  frequency?: number;
  children: React.ReactNode;
}

export const ScreenShake: React.FC<ScreenShakeProps> = ({
  triggerFrame,
  durationFrames = 22,
  amount = 18,
  frequency = 0.55,
  children,
}) => {
  const frame = useCurrentFrame();
  const local = frame - triggerFrame;
  if (local < 0 || local > durationFrames) {
    return <div style={{ position: "absolute", inset: 0 }}>{children}</div>;
  }
  const t = local / durationFrames;
  const decay = Math.exp(-3.5 * t);
  const phase = local * frequency;
  const dx =
    (random(`sx-${Math.floor(phase)}`) - 0.5) * 2 * amount * decay;
  const dy =
    (random(`sy-${Math.floor(phase)}`) - 0.5) * 2 * amount * decay * 0.6;
  const rot = (random(`sr-${Math.floor(phase)}`) - 0.5) * 0.8 * decay;
  return (
    <div
      style={{
        position: "absolute",
        inset: 0,
        transform: `translate3d(${dx}px, ${dy}px, 0) rotate(${rot}deg)`,
        willChange: "transform",
      }}
    >
      {children}
    </div>
  );
};
