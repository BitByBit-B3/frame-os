import React from "react";

interface ReflectionProps {
  intensity?: number;
  offsetY?: number;
  blur?: number;
  children: React.ReactNode;
}

export const Reflection: React.FC<ReflectionProps> = ({
  intensity = 0.35,
  offsetY = 8,
  blur = 18,
  children,
}) => {
  return (
    <div style={{ position: "relative", display: "block" }}>
      {children}
      <div
        style={{
          position: "absolute",
          top: "100%",
          left: 0,
          right: 0,
          transform: `scaleY(-1) translateY(${offsetY}px)`,
          transformOrigin: "top center",
          opacity: intensity,
          filter: `blur(${blur}px)`,
          maskImage:
            "linear-gradient(to bottom, rgba(0,0,0,0.6) 0%, transparent 60%)",
          WebkitMaskImage:
            "linear-gradient(to bottom, rgba(0,0,0,0.6) 0%, transparent 60%)",
          pointerEvents: "none",
        }}
      >
        {children}
      </div>
    </div>
  );
};
