import React from "react";

interface KeyLightProps {
  x?: number;
  y?: number;
  intensity?: number;
  color?: string;
  size?: number;
}

export const KeyLight: React.FC<KeyLightProps> = ({
  x = 0.18,
  y = -0.05,
  intensity = 0.22,
  color = "255,255,255",
  size = 0.85,
}) => {
  return (
    <div
      style={{
        position: "absolute",
        inset: 0,
        background: `radial-gradient(ellipse ${size * 80}% ${size * 60}% at ${x * 100}% ${y * 100}%, rgba(${color},${intensity}) 0%, rgba(${color},${intensity * 0.5}) 25%, transparent 60%)`,
        pointerEvents: "none",
      }}
    />
  );
};
