import React from "react";
import { interpolate, useCurrentFrame, Easing } from "remotion";
import { ENTRANCE } from "@frameos/brand";

interface TextRevealProps {
  text: string;
  startFrame: number;
  durationFrames: number;
  style?: React.CSSProperties;
  staggerFrames?: number;
}

export const TextReveal: React.FC<TextRevealProps> = ({
  text,
  startFrame,
  durationFrames,
  style,
  staggerFrames = 1,
}) => {
  const frame = useCurrentFrame();
  return (
    <div style={{ display: "inline-block", ...style }}>
      {text.split("").map((ch, i) => {
        const charStart = startFrame + i * staggerFrames;
        const t = interpolate(
          frame,
          [charStart, charStart + durationFrames],
          [0, 1],
          {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
            easing: Easing.bezier(ENTRANCE[0], ENTRANCE[1], ENTRANCE[2], ENTRANCE[3]),
          },
        );
        return (
          <span
            key={i}
            style={{
              display: "inline-block",
              opacity: t,
              transform: `translateY(${(1 - t) * 18}px)`,
              whiteSpace: ch === " " ? "pre" : "normal",
            }}
          >
            {ch === " " ? " " : ch}
          </span>
        );
      })}
    </div>
  );
};
