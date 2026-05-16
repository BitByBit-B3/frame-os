import React from "react";
import { spring, useCurrentFrame, useVideoConfig } from "remotion";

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
  uppercase = false,
  align = "center",
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const local = Math.max(0, frame - startFrame);

  const spr = spring({
    frame: local,
    fps,
    config: { damping: 11, stiffness: 220, mass: 0.55 },
  });

  const baseScale = 0.78 + (1.0 - 0.78) * spr;
  const breath = 1 + Math.sin(local / 24) * 0.004;
  const scale = baseScale * breath;
  const dropIn = (1 - spr) * 18;

  const motionBlur = Math.max(0, 24 - local * 2.4);

  const aberration = 26 * Math.exp(-local / 7);
  const opacity = Math.min(1, local / 1.8);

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
          transform: `translate3d(0, ${dropIn}px, 0) scale(${scale})`,
          filter: motionBlur > 0.4 ? `blur(${motionBlur}px)` : "none",
          textShadow: `
            ${aberration}px 0 0 ${accentColor},
            ${-aberration}px 0 0 rgba(56,189,248,0.85),
            0 0 ${72 + aberration * 4}px rgba(167,139,250,${0.25 + opacity * 0.35})
          `,
          willChange: "transform, filter",
        }}
      >
        {text}
      </div>
    </div>
  );
};
