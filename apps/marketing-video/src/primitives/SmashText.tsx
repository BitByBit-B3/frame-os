import React from "react";
import { interpolate, useCurrentFrame, Easing } from "remotion";

interface SmashTextProps {
  text: string;
  startFrame: number;
  fontSize?: number;
  fontFamily?: string;
  letterSpacing?: string;
  fontWeight?: number;
  color?: string;
  accentColor?: string;
  uppercase?: boolean;
  align?: "left" | "center" | "right";
}

export const SmashText: React.FC<SmashTextProps> = ({
  text,
  startFrame,
  fontSize = 220,
  fontFamily = "Inter, system-ui, sans-serif",
  letterSpacing = "-0.05em",
  fontWeight = 900,
  color = "rgba(248,248,250,1)",
  accentColor = "rgba(167,139,250,1)",
  uppercase = true,
  align = "center",
}) => {
  const frame = useCurrentFrame();
  const local = frame - startFrame;

  const scale = interpolate(local, [0, 4, 8], [1.45, 0.94, 1.0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.bezier(0.16, 1, 0.3, 1),
  });
  const opacity = interpolate(local, [0, 4], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const aberration = interpolate(local, [0, 6, 14], [16, 4, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const shakeX = interpolate(local, [0, 8], [12, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  return (
    <div
      style={{
        position: "absolute",
        inset: 0,
        display: "flex",
        alignItems: "center",
        justifyContent:
          align === "center"
            ? "center"
            : align === "left"
              ? "flex-start"
              : "flex-end",
        padding: align === "center" ? 0 : "0 80px",
        opacity,
      }}
    >
      <div
        style={{
          position: "relative",
          fontFamily,
          fontSize,
          fontWeight,
          letterSpacing,
          lineHeight: 0.9,
          textTransform: uppercase ? "uppercase" : "none",
          color,
          transform: `scale(${scale}) translateX(${shakeX}px)`,
          textShadow: `
            ${aberration}px 0 0 ${accentColor},
            ${-aberration}px 0 0 rgba(56,189,248,0.85),
            0 0 60px rgba(167,139,250,${0.25 + opacity * 0.25})
          `,
        }}
      >
        {text}
      </div>
    </div>
  );
};
