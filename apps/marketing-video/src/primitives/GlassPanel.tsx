import React from "react";
import { COLORS } from "@frameos/brand";

interface GlassPanelProps {
  rotateY?: number;
  rotateX?: number;
  translateZ?: number;
  width?: number | string;
  height?: number | string;
  glowColor?: string;
  children?: React.ReactNode;
  style?: React.CSSProperties;
}

export const GlassPanel: React.FC<GlassPanelProps> = ({
  rotateY = 0,
  rotateX = 0,
  translateZ = 0,
  width = "100%",
  height = "100%",
  glowColor = COLORS.accentGlow,
  children,
  style,
}) => {
  return (
    <div
      style={{
        width,
        height,
        position: "relative",
        transform: `translateZ(${translateZ}px) rotateX(${rotateX}deg) rotateY(${rotateY}deg)`,
        transformStyle: "preserve-3d",
        borderRadius: 18,
        background:
          "linear-gradient(135deg, rgba(255,255,255,0.06) 0%, rgba(255,255,255,0.02) 50%, rgba(255,255,255,0.04) 100%)",
        backdropFilter: "blur(24px)",
        border: "1px solid rgba(255,255,255,0.10)",
        boxShadow: `
          0 30px 80px -20px rgba(0,0,0,0.7),
          0 0 60px ${glowColor},
          inset 0 1px 0 rgba(255,255,255,0.08)
        `,
        overflow: "hidden",
        ...style,
      }}
    >
      {children}
    </div>
  );
};
