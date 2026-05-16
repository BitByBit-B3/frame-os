import React from "react";
import {
  AbsoluteFill,
  interpolate,
  useCurrentFrame,
  useVideoConfig,
  Easing,
} from "remotion";
import { COLORS, ENTRANCE, EXIT, TYPE, loadBrandFonts } from "@frameos/brand";

loadBrandFonts();

interface TriggerSceneProps {
  command: string;
}

const TypewriterCommand: React.FC<{ text: string }> = ({ text }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const totalChars = text.length;
  const typeWindow = fps * 1.4;
  const charsShown = Math.min(
    totalChars,
    Math.floor((frame / typeWindow) * totalChars),
  );
  const glow = interpolate(frame, [fps * 1.5, fps * 2], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  return (
    <div
      style={{
        fontFamily: TYPE.mono.family,
        fontSize: 64,
        color: COLORS.fg,
        letterSpacing: "-0.01em",
        textShadow: glow ? `0 0 24px ${COLORS.accent}` : "none",
      }}
    >
      <span style={{ color: COLORS.accent }}>{text.slice(0, charsShown)}</span>
      <span
        style={{
          display: "inline-block",
          width: 4,
          height: 56,
          background: COLORS.fg,
          marginLeft: 6,
          verticalAlign: "middle",
          opacity: Math.floor(frame / 12) % 2,
        }}
      />
    </div>
  );
};

const HorizonSweep: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps, width } = useVideoConfig();
  const start = fps * 2;
  const t = interpolate(frame, [start, start + 24], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.bezier(
      ENTRANCE[0],
      ENTRANCE[1],
      ENTRANCE[2],
      ENTRANCE[3],
    ),
  });
  const fade = interpolate(frame, [start + 30, start + 60], [1, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.bezier(EXIT[0], EXIT[1], EXIT[2], EXIT[3]),
  });
  return (
    <div
      style={{
        position: "absolute",
        top: "50%",
        left: 0,
        width: width * t,
        height: 4,
        background: COLORS.accent,
        boxShadow: `0 0 60px ${COLORS.accent}, 0 0 120px ${COLORS.accentGlow}`,
        opacity: fade,
        transformOrigin: "left center",
      }}
    />
  );
};

export const TriggerScene: React.FC<TriggerSceneProps> = ({ command }) => {
  return (
    <AbsoluteFill
      style={{
        background: COLORS.bg,
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <TypewriterCommand text={command} />
      <HorizonSweep />
    </AbsoluteFill>
  );
};
