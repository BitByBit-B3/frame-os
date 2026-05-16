import React from "react";
import { interpolate, useCurrentFrame, Easing } from "remotion";
import { APPLE_EASE_OUT, TYPE } from "@frameos/brand";

interface TitleCardProps {
  lines: string[];
  startFrame?: number;
  staggerFrames?: number;
  durationFrames?: number;
  fontSize?: number;
}

export const TitleCard: React.FC<TitleCardProps> = ({
  lines,
  startFrame = 0,
  staggerFrames = 12,
  durationFrames = 28,
  fontSize = 96,
}) => {
  const frame = useCurrentFrame();
  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        gap: fontSize * 0.18,
        textAlign: "center",
      }}
    >
      {lines.map((line, i) => {
        const lineStart = startFrame + i * staggerFrames;
        const t = interpolate(
          frame,
          [lineStart, lineStart + durationFrames],
          [0, 1],
          {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
            easing: Easing.bezier(
              APPLE_EASE_OUT[0],
              APPLE_EASE_OUT[1],
              APPLE_EASE_OUT[2],
              APPLE_EASE_OUT[3],
            ),
          },
        );
        const clip = `inset(${(1 - t) * 100}% 0 0 0)`;
        return (
          <div
            key={i}
            style={{
              display: "inline-block",
              clipPath: clip,
              WebkitClipPath: clip,
              transform: `translateY(${(1 - t) * 18}px)`,
              fontFamily: TYPE.display.family,
              fontSize,
              fontWeight: TYPE.display.weights.semibold,
              letterSpacing: "-0.04em",
              lineHeight: 0.95,
              color: "rgba(248,248,250,0.98)",
              textShadow: "0 1px 0 rgba(255,255,255,0.06)",
            }}
          >
            {line}
          </div>
        );
      })}
    </div>
  );
};
