import React from "react";

interface GlassCardProps {
  width?: number | string;
  height?: number | string;
  blur?: number;
  saturate?: number;
  borderRadius?: number;
  tint?: string;
  children?: React.ReactNode;
  style?: React.CSSProperties;
}

export const GlassCard: React.FC<GlassCardProps> = ({
  width = "100%",
  height = "100%",
  blur = 40,
  saturate = 1.4,
  borderRadius = 22,
  tint = "rgba(20,18,28,0.55)",
  children,
  style,
}) => {
  return (
    <div
      style={{
        position: "relative",
        width,
        height,
        borderRadius,
        background: tint,
        backdropFilter: `blur(${blur}px) saturate(${saturate})`,
        WebkitBackdropFilter: `blur(${blur}px) saturate(${saturate})`,
        border: "1px solid rgba(255,255,255,0.12)",
        boxShadow: `
          0 50px 100px -20px rgba(0,0,0,0.5),
          0 30px 60px -15px rgba(0,0,0,0.4),
          0 15px 30px -10px rgba(0,0,0,0.35),
          0 0 0 1px rgba(255,255,255,0.04),
          inset 0 1px 0 rgba(255,255,255,0.14),
          inset 0 0 60px rgba(255,255,255,0.02)
        `,
        overflow: "hidden",
        ...style,
      }}
    >
      <div
        style={{
          position: "absolute",
          top: 0,
          left: 0,
          right: 0,
          height: "40%",
          background:
            "linear-gradient(180deg, rgba(255,255,255,0.08) 0%, transparent 100%)",
          pointerEvents: "none",
          borderRadius: `${borderRadius}px ${borderRadius}px 0 0`,
        }}
      />
      {children}
    </div>
  );
};
