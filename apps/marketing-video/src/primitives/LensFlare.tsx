import React from "react";
import { interpolate, useCurrentFrame, Easing } from "remotion";

interface LensFlareProps {
  x?: number;
  y?: number;
  startFrame?: number;
  durationFrames?: number;
  intensity?: number;
  hue1?: string;
  hue2?: string;
}

export const LensFlare: React.FC<LensFlareProps> = ({
  x = 0.5,
  y = 0.5,
  startFrame = 0,
  durationFrames = 80,
  intensity = 1,
  hue1 = "rgba(196,132,252",
  hue2 = "rgba(56,189,248",
}) => {
  const frame = useCurrentFrame();
  const local = Math.max(0, frame - startFrame);
  const peak = interpolate(
    local,
    [0, durationFrames * 0.25, durationFrames],
    [0, 1, 0.35],
    {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: Easing.bezier(0.22, 1, 0.36, 1),
    },
  );
  const shimmer = 1 + Math.sin(frame / 11) * 0.12;
  const a = peak * intensity * shimmer;

  return (
    <div
      style={{
        position: "absolute",
        inset: 0,
        pointerEvents: "none",
        mixBlendMode: "screen",
      }}
    >
      <div
        style={{
          position: "absolute",
          left: `${x * 100}%`,
          top: `${y * 100}%`,
          width: 1800,
          height: 6,
          background: `linear-gradient(90deg, transparent 0%, ${hue1},${a * 0.8}) 30%, ${hue2},${a}) 50%, ${hue1},${a * 0.8}) 70%, transparent 100%)`,
          transform: "translate(-50%, -50%)",
          filter: "blur(3px)",
        }}
      />
      <div
        style={{
          position: "absolute",
          left: `${x * 100}%`,
          top: `${y * 100}%`,
          width: 2400,
          height: 1,
          background: `linear-gradient(90deg, transparent 0%, ${hue2},${a * 0.45}) 50%, transparent 100%)`,
          transform: "translate(-50%, -50%)",
          filter: "blur(0.4px)",
        }}
      />
      <div
        style={{
          position: "absolute",
          left: `${x * 100}%`,
          top: `${y * 100}%`,
          width: 360,
          height: 360,
          borderRadius: "50%",
          background: `radial-gradient(circle, rgba(255,255,255,${a * 0.85}) 0%, ${hue1},${a * 0.55}) 20%, ${hue1},${a * 0.18}) 50%, transparent 75%)`,
          transform: "translate(-50%, -50%)",
          filter: "blur(2px)",
        }}
      />
      <div
        style={{
          position: "absolute",
          left: `${x * 100 + 12}%`,
          top: `${y * 100 + 6}%`,
          width: 40,
          height: 40,
          borderRadius: "50%",
          background: `radial-gradient(circle, ${hue2},${a * 0.6}) 0%, transparent 70%)`,
          transform: "translate(-50%, -50%)",
          filter: "blur(4px)",
        }}
      />
      <div
        style={{
          position: "absolute",
          left: `${x * 100 - 10}%`,
          top: `${y * 100 - 4}%`,
          width: 60,
          height: 60,
          borderRadius: "50%",
          background: `radial-gradient(circle, ${hue1},${a * 0.55}) 0%, transparent 70%)`,
          transform: "translate(-50%, -50%)",
          filter: "blur(5px)",
        }}
      />
      <div
        style={{
          position: "absolute",
          left: `${x * 100 + 20}%`,
          top: `${y * 100 + 9}%`,
          width: 24,
          height: 24,
          borderRadius: "50%",
          background: `rgba(255,255,255,${a * 0.7})`,
          transform: "translate(-50%, -50%)",
          filter: "blur(2px)",
        }}
      />
    </div>
  );
};
