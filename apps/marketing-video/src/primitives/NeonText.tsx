import React from "react";
import { COLORS } from "@frameos/brand";

interface NeonTextProps {
  text: string;
  color?: string;
  glowColor?: string;
  style?: React.CSSProperties;
}

export const NeonText: React.FC<NeonTextProps> = ({
  text,
  color = COLORS.fg,
  glowColor = COLORS.accent,
  style,
}) => {
  return (
    <span
      style={{
        color,
        textShadow: `
          0 0 6px ${glowColor},
          0 0 14px ${glowColor},
          0 0 28px ${glowColor},
          0 0 60px ${glowColor}
        `,
        ...style,
      }}
    >
      {text}
    </span>
  );
};
