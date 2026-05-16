import React from "react";
import {
  AbsoluteFill,
  interpolate,
  useCurrentFrame,
  useVideoConfig,
  Easing,
} from "remotion";
import { APPLE_EASE_OUT, TYPE, loadBrandFonts } from "@frameos/brand";
import {
  IntelligenceBackdrop,
  MaskReveal,
  Vignette,
  VolumetricHaze,
} from "../primitives";

loadBrandFonts();

interface OutroProps {
  wordmark: string;
  tagline: string;
}

const FadeOut: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const o = interpolate(frame, [fps * 3.3, fps * 4], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.bezier(
      APPLE_EASE_OUT[0],
      APPLE_EASE_OUT[1],
      APPLE_EASE_OUT[2],
      APPLE_EASE_OUT[3],
    ),
  });
  return (
    <div
      style={{
        position: "absolute",
        inset: 0,
        background: "#06070b",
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
        background: "#06070b",
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <IntelligenceBackdrop intensity={0.7} />
      <VolumetricHaze angle={45} intensity={0.1} />
      <div
        style={{
          position: "relative",
          textAlign: "center",
          zIndex: 2,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          gap: 44,
        }}
      >
        <div style={{ display: "block" }}>
          <MaskReveal
            startFrame={Math.floor(fps * 0.6)}
            durationFrames={Math.floor(fps * 1.0)}
            direction="up"
          >
            <div
              style={{
                fontFamily: TYPE.display.family,
                fontSize: 220,
                fontWeight: TYPE.display.weights.semibold,
                color: "rgba(248,248,250,0.98)",
                letterSpacing: "-0.058em",
                lineHeight: 1,
                textShadow: `
                  0 0 30px rgba(196,132,252,0.22),
                  0 0 90px rgba(139,92,246,0.16)
                `,
              }}
            >
              {wordmark}
            </div>
          </MaskReveal>
        </div>
        <div style={{ display: "block" }}>
          <MaskReveal
            startFrame={Math.floor(fps * 1.7)}
            durationFrames={Math.floor(fps * 0.7)}
            direction="up"
          >
            <div
              style={{
                fontFamily: TYPE.mono.family,
                fontSize: 18,
                color: "rgba(255,255,255,0.55)",
                letterSpacing: "0.46em",
                textTransform: "uppercase",
              }}
            >
              {tagline}
            </div>
          </MaskReveal>
        </div>
      </div>
      <Vignette intensity={0.6} />
      <FadeOut />
    </AbsoluteFill>
  );
};
