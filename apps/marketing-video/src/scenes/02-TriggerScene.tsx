import React from "react";
import {
  AbsoluteFill,
  interpolate,
  useCurrentFrame,
  useVideoConfig,
  Easing,
} from "remotion";
import { COLORS, TYPE, loadBrandFonts } from "@frameos/brand";
import { KeyLight, Vignette } from "../primitives";

loadBrandFonts();

interface TriggerSceneProps {
  command: string;
}

// Apple-restrained: black void, single cursor blink, slow typewriter in
// pure white. The accent appears as a slow underline glow only at the
// very end. No lasers, no horizon sweep, no synthwave grid.
const Typewriter: React.FC<{ text: string }> = ({ text }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const startType = fps * 0.4;
  const typeWindow = fps * 1.2;
  const charsShown = Math.max(
    0,
    Math.min(
      text.length,
      Math.floor(((frame - startType) / typeWindow) * text.length),
    ),
  );
  const cursorOn = Math.floor(frame / 14) % 2 === 0;
  const cursorOpacity = interpolate(frame, [0, fps * 0.3], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const fontSize = 96;
  return (
    <div
      style={{
        fontFamily: TYPE.mono.family,
        fontSize,
        color: "rgba(245,245,247,0.98)",
        letterSpacing: "-0.02em",
        fontWeight: 400,
        display: "flex",
        alignItems: "center",
        height: fontSize * 1.1,
      }}
    >
      <span>{text.slice(0, charsShown)}</span>
      <span
        style={{
          display: "inline-block",
          width: 4,
          height: fontSize * 0.78,
          background: "rgba(245,245,247,0.95)",
          marginLeft: 4,
          opacity: cursorOpacity * (cursorOn ? 1 : 0),
        }}
      />
    </div>
  );
};

const AccentUnderline: React.FC<{ textWidthEstimate: number }> = ({
  textWidthEstimate,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const start = fps * 2.0;
  const t = interpolate(frame, [start, start + 18], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.bezier(0.22, 1, 0.36, 1),
  });
  const fade = interpolate(frame, [start + 40, fps * 4], [1, 0.4], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  return (
    <div
      style={{
        marginTop: 20,
        width: textWidthEstimate * t,
        height: 2,
        background: COLORS.fg,
        boxShadow: `0 0 12px ${COLORS.accent}, 0 0 40px ${COLORS.accent}`,
        opacity: fade,
        alignSelf: "flex-start",
      }}
    />
  );
};

export const TriggerScene: React.FC<TriggerSceneProps> = ({ command }) => {
  return (
    <AbsoluteFill style={{ background: "#06070b" }}>
      <KeyLight x={0.5} y={-0.1} intensity={0.1} size={1.2} />
      <AbsoluteFill
        style={{
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "flex-start",
          }}
        >
          <Typewriter text={command} />
          <AccentUnderline textWidthEstimate={command.length * 48} />
        </div>
      </AbsoluteFill>
      <Vignette intensity={0.55} />
    </AbsoluteFill>
  );
};
