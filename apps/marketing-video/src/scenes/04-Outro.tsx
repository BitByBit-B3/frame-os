import React from "react";
import {
  AbsoluteFill,
  interpolate,
  useCurrentFrame,
  useVideoConfig,
  Easing,
} from "remotion";
import { COLORS, ENTRANCE, EXIT, TYPE, loadBrandFonts } from "@frameos/brand";
import { TextReveal } from "../primitives";

loadBrandFonts();

interface OutroProps {
  wordmark: string;
  tagline: string;
}

const HorizonReturn: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps, width } = useVideoConfig();
  const t = interpolate(frame, [0, fps * 0.7], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.bezier(
      ENTRANCE[0],
      ENTRANCE[1],
      ENTRANCE[2],
      ENTRANCE[3],
    ),
  });
  const fade = interpolate(frame, [fps * 1.4, fps * 2.2], [1, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.bezier(EXIT[0], EXIT[1], EXIT[2], EXIT[3]),
  });
  return (
    <div
      style={{
        position: "absolute",
        top: "50%",
        left: "50%",
        width: width * t,
        height: 4,
        background: COLORS.accent,
        boxShadow: `0 0 60px ${COLORS.accent}, 0 0 120px ${COLORS.accentGlow}`,
        opacity: fade,
        transformOrigin: "left center",
        transform: `translate(-50%, -50%)`,
      }}
    />
  );
};

const FadeOut: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const o = interpolate(frame, [fps * 3.3, fps * 4], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  return (
    <div
      style={{
        position: "absolute",
        inset: 0,
        background: COLORS.bg,
        opacity: o,
      }}
    />
  );
};

export const Outro: React.FC<OutroProps> = ({ wordmark, tagline }) => {
  const { fps } = useVideoConfig();
  return (
    <AbsoluteFill
      style={{
        background: COLORS.bg,
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <HorizonReturn />
      <div style={{ position: "relative", textAlign: "center" }}>
        <TextReveal
          text={wordmark}
          startFrame={Math.floor(fps * 1.2)}
          durationFrames={fps * 0.4}
          staggerFrames={2}
          style={{
            fontFamily: TYPE.display.family,
            fontSize: 140,
            fontWeight: TYPE.display.weights.semibold,
            color: COLORS.fg,
            letterSpacing: "-0.04em",
            lineHeight: 1,
            marginBottom: 32,
          }}
        />
        <div>
          <TextReveal
            text={tagline}
            startFrame={Math.floor(fps * 2.4)}
            durationFrames={fps * 0.5}
            staggerFrames={1}
            style={{
              fontFamily: TYPE.mono.family,
              fontSize: 24,
              color: COLORS.muted,
              letterSpacing: "0.16em",
              textTransform: "uppercase",
            }}
          />
        </div>
      </div>
      <FadeOut />
    </AbsoluteFill>
  );
};
