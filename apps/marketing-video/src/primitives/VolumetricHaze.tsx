import React from "react";

interface VolumetricHazeProps {
  angle?: number;
  intensity?: number;
}

export const VolumetricHaze: React.FC<VolumetricHazeProps> = ({
  angle = 35,
  intensity = 0.18,
}) => {
  return (
    <>
      <div
        style={{
          position: "absolute",
          inset: 0,
          background: `linear-gradient(${angle}deg, transparent 30%, rgba(255,255,255,${intensity * 0.5}) 50%, transparent 70%)`,
          mixBlendMode: "screen",
          filter: "blur(40px)",
          pointerEvents: "none",
        }}
      />
      <div
        style={{
          position: "absolute",
          inset: 0,
          background: `linear-gradient(${angle + 20}deg, transparent 40%, rgba(196,132,252,${intensity * 0.3}) 55%, transparent 70%)`,
          mixBlendMode: "screen",
          filter: "blur(80px)",
          pointerEvents: "none",
        }}
      />
    </>
  );
};
