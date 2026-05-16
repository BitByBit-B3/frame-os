import React from "react";
import { interpolate, useCurrentFrame, Easing } from "remotion";

interface MaskRevealProps {
  startFrame: number;
  durationFrames: number;
  direction?: "up" | "down" | "right" | "left";
  children: React.ReactNode;
}

// Apple-keynote-style mask reveal: a clip-path slides to expose the children
// from one edge, like a curtain. No fade — pure geometric reveal.
export const MaskReveal: React.FC<MaskRevealProps> = ({
  startFrame,
  durationFrames,
  direction = "up",
  children,
}) => {
  const frame = useCurrentFrame();
  const t = interpolate(
    frame,
    [startFrame, startFrame + durationFrames],
    [0, 1],
    {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: Easing.bezier(0.22, 1, 0.36, 1),
    },
  );
  const clip = {
    up: `inset(${(1 - t) * 100}% 0 0 0)`,
    down: `inset(0 0 ${(1 - t) * 100}% 0)`,
    right: `inset(0 0 0 ${(1 - t) * 100}%)`,
    left: `inset(0 ${(1 - t) * 100}% 0 0)`,
  }[direction];
  const offset = {
    up: `translateY(${(1 - t) * 24}px)`,
    down: `translateY(${(1 - t) * -24}px)`,
    right: `translateX(${(1 - t) * -24}px)`,
    left: `translateX(${(1 - t) * 24}px)`,
  }[direction];
  return (
    <div
      style={{
        display: "inline-block",
        clipPath: clip,
        WebkitClipPath: clip,
        transform: offset,
      }}
    >
      {children}
    </div>
  );
};
