import React from "react";
import { COLORS } from "@frameos/brand";

interface SpotlightProps {
  x: number;
  y: number;
  radius: number;
  color?: string;
}

export const Spotlight: React.FC<SpotlightProps> = ({
  x,
  y,
  radius,
  color = COLORS.accentGlow,
}) => {
  return (
    <div
      style={{
        position: "absolute",
        inset: 0,
        background: `radial-gradient(circle at ${x * 100}% ${y * 100}%, ${color} 0%, transparent ${radius * 100}%)`,
        pointerEvents: "none",
      }}
    />
  );
};
