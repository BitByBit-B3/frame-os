import React from "react";
import { interpolate, useCurrentFrame, Easing } from "remotion";

interface LightBeamProps {
  angle?: number;
  hue?: string;
  startFrame?: number;
  sweepDurationFrames?: number;
  intensity?: number;
  width?: number;
  blur?: number;
}

export const LightBeam: React.FC<LightBeamProps> = ({
  angle = 28,
  hue = "rgba(196, 132, 252",
  startFrame = 0,
  sweepDurationFrames = 50,
  intensity = 1,
  width = 540,
  blur = 60,
}) => {
  const frame = useCurrentFrame();
  const local = Math.max(0, frame - startFrame);
  const sweep = interpolate(local, [0, sweepDurationFrames], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.bezier(0.22, 1, 0.36, 1),
  });
  const settle = interpolate(
    local,
    [sweepDurationFrames, sweepDurationFrames + 30],
    [1, 0.45],
    {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: Easing.bezier(0.4, 0, 0.6, 1),
    },
  );
  const shimmer = 1 + Math.sin(frame / 18) * 0.07;
  const offsetX = -400 + sweep * 1800;
  const baseAlpha = intensity * settle * shimmer;
  return (
    <>
      <div
        style={{
          position: "absolute",
          inset: 0,
          background: `linear-gradient(${angle}deg, transparent 0%, ${hue},${baseAlpha * 0.85}) 50%, transparent 100%)`,
          mixBlendMode: "screen",
          filter: `blur(${blur}px)`,
          transform: `translateX(${offsetX}px)`,
          width,
          left: "50%",
          marginLeft: -width / 2,
          pointerEvents: "none",
        }}
      />
      <div
        style={{
          position: "absolute",
          inset: 0,
          background: `linear-gradient(${angle}deg, transparent 30%, ${hue},${baseAlpha * 0.45}) 50%, transparent 70%)`,
          mixBlendMode: "screen",
          filter: `blur(${blur * 2}px)`,
          transform: `translateX(${offsetX}px)`,
          width: width * 2,
          left: "50%",
          marginLeft: -width,
          pointerEvents: "none",
        }}
      />
      <div
        style={{
          position: "absolute",
          inset: 0,
          background: `radial-gradient(ellipse 30% 70% at ${20 + sweep * 60}% 50%, ${hue},${baseAlpha * 0.5}) 0%, transparent 60%)`,
          mixBlendMode: "screen",
          filter: "blur(50px)",
          pointerEvents: "none",
        }}
      />
    </>
  );
};
