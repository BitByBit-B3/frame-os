import React from "react";

interface FloorShadowProps {
  width?: number | string;
  y?: string;
  intensity?: number;
  blur?: number;
}

export const FloorShadow: React.FC<FloorShadowProps> = ({
  width = "70%",
  y = "78%",
  intensity = 0.7,
  blur = 80,
}) => {
  return (
    <div
      style={{
        position: "absolute",
        left: "50%",
        top: y,
        width,
        height: 80,
        transform: "translate(-50%, -50%)",
        background: `radial-gradient(ellipse 50% 50% at 50% 50%, rgba(0,0,0,${intensity}) 0%, transparent 70%)`,
        filter: `blur(${blur}px)`,
        pointerEvents: "none",
      }}
    />
  );
};
