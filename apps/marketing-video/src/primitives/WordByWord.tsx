import React from "react";
import { spring, useCurrentFrame, useVideoConfig } from "remotion";

interface WordByWordProps {
  text: string;
  startFrame?: number;
  staggerFrames?: number;
  style?: React.CSSProperties;
}

export const WordByWord: React.FC<WordByWordProps> = ({
  text,
  startFrame = 0,
  staggerFrames = 3,
  style,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const words = text.split(" ");
  return (
    <div
      style={{
        display: "inline-flex",
        flexWrap: "wrap",
        gap: "0.34em",
        justifyContent: "center",
        ...style,
      }}
    >
      {words.map((word, i) => {
        const local = Math.max(0, frame - startFrame - i * staggerFrames);
        const spr = spring({
          frame: local,
          fps,
          config: { damping: 18, stiffness: 130, mass: 0.6 },
        });
        return (
          <span
            key={i}
            style={{
              display: "inline-block",
              opacity: spr,
              transform: `translateY(${(1 - spr) * 18}px)`,
              willChange: "transform, opacity",
            }}
          >
            {word}
          </span>
        );
      })}
    </div>
  );
};
