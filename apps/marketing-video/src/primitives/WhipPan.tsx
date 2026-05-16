import React from "react";
import { interpolate, useCurrentFrame, Easing } from "remotion";

interface WhipPanProps {
  triggerFrame: number;
  durationFrames?: number;
  direction?: "left" | "right" | "up" | "down";
  intensity?: number;
}

export const WhipPan: React.FC<WhipPanProps> = ({
  triggerFrame,
  durationFrames = 8,
  direction = "right",
  intensity = 120,
}) => {
  const frame = useCurrentFrame();
  const local = frame - triggerFrame;
  if (local < 0 || local > durationFrames) return null;
  const t = local / durationFrames;
  const wave = Math.sin(t * Math.PI);
  const blur = wave * 24;
  const opacity = wave * 0.55;
  const offset = interpolate(t, [0, 0.5, 1], [0, intensity, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.bezier(0.4, 0, 0.6, 1),
  });
  const transform =
    direction === "left"
      ? `translateX(-${offset}px)`
      : direction === "right"
        ? `translateX(${offset}px)`
        : direction === "up"
          ? `translateY(-${offset}px)`
          : `translateY(${offset}px)`;
  return (
    <div
      style={{
        position: "absolute",
        inset: 0,
        background:
          "linear-gradient(90deg, transparent 0%, rgba(255,255,255,0.4) 50%, transparent 100%)",
        opacity,
        filter: `blur(${blur}px)`,
        transform,
        mixBlendMode: "screen",
        pointerEvents: "none",
        zIndex: 30,
      }}
    />
  );
};
