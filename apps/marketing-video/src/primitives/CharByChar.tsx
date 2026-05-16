import React from "react";
import { useCurrentFrame } from "remotion";

interface CharByCharProps {
  text: string;
  startFrame?: number;
  charsPerSecond?: number;
  showCaret?: boolean;
  fps?: number;
  style?: React.CSSProperties;
  caretColor?: string;
}

export const CharByChar: React.FC<CharByCharProps> = ({
  text,
  startFrame = 0,
  charsPerSecond = 24,
  showCaret = true,
  fps = 30,
  style,
  caretColor = "currentColor",
}) => {
  const frame = useCurrentFrame();
  const local = Math.max(0, frame - startFrame);
  const charsShown = Math.min(
    text.length,
    Math.floor((local / fps) * charsPerSecond),
  );
  const caretOn = Math.floor(frame / 9) % 2 === 0;
  const shown = text.slice(0, charsShown);
  return (
    <span style={{ display: "inline-flex", alignItems: "center", ...style }}>
      <span>{shown}</span>
      {showCaret && (
        <span
          style={{
            display: "inline-block",
            width: "0.55em",
            height: "1em",
            background: caretColor,
            marginLeft: 4,
            opacity: caretOn ? 0.9 : 0,
            verticalAlign: "middle",
          }}
        />
      )}
    </span>
  );
};
