import React from "react";
import { interpolate, useCurrentFrame, useVideoConfig, Easing } from "remotion";
import { APPLE_EASE_OUT } from "@frameos/brand";

interface LetterboxProps {
  ratio?: number;
  fadeInSeconds?: number;
}

export const Letterbox: React.FC<LetterboxProps> = ({
  ratio = 2.35,
  fadeInSeconds = 0.6,
}) => {
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const visibleHeight = width / ratio;
  const barHeight = Math.max(0, (height - visibleHeight) / 2);
  const t = interpolate(frame, [0, fps * fadeInSeconds], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.bezier(
      APPLE_EASE_OUT[0],
      APPLE_EASE_OUT[1],
      APPLE_EASE_OUT[2],
      APPLE_EASE_OUT[3],
    ),
  });
  return (
    <>
      <div
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          top: 0,
          height: barHeight,
          background: "#000",
          transform: `translateY(${(1 - t) * -barHeight}px)`,
          zIndex: 50,
          pointerEvents: "none",
        }}
      />
      <div
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          bottom: 0,
          height: barHeight,
          background: "#000",
          transform: `translateY(${(1 - t) * barHeight}px)`,
          zIndex: 50,
          pointerEvents: "none",
        }}
      />
    </>
  );
};
