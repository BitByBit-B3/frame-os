import React from "react";
import {
  AbsoluteFill,
  interpolate,
  useCurrentFrame,
  useVideoConfig,
  Easing,
} from "remotion";
import { TYPE, loadBrandFonts } from "@frameos/brand";
import { KeyLight, MaskReveal, Vignette } from "../primitives";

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
    easing: Easing.bezier(0.4, 0, 0.6, 1),
  });
  return (
    <div
      style={{
        position: "absolute",
        inset: 0,
        background: "#000",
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
        background: "#000",
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <KeyLight x={0.5} y={-0.05} intensity={0.18} size={1.0} />
      <KeyLight
        x={0.5}
        y={1.1}
        intensity={0.14}
        color="139,92,246"
        size={1.3}
      />
      <div
        style={{
          position: "relative",
          textAlign: "center",
          zIndex: 2,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          gap: 40,
        }}
      >
        <div style={{ display: "block" }}>
          <MaskReveal
            startFrame={Math.floor(fps * 0.7)}
            durationFrames={Math.floor(fps * 1.0)}
            direction="up"
          >
            <div
              style={{
                fontFamily: TYPE.display.family,
                fontSize: 200,
                fontWeight: TYPE.display.weights.semibold,
                color: "rgba(245,245,247,0.98)",
                letterSpacing: "-0.055em",
                lineHeight: 1,
                textShadow: `
                  0 0 24px rgba(139,92,246,0.18),
                  0 0 80px rgba(139,92,246,0.10)
                `,
              }}
            >
              {wordmark}
            </div>
          </MaskReveal>
        </div>
        <div style={{ display: "block" }}>
          <MaskReveal
            startFrame={Math.floor(fps * 1.8)}
            durationFrames={Math.floor(fps * 0.7)}
            direction="up"
          >
            <div
              style={{
                fontFamily: TYPE.mono.family,
                fontSize: 18,
                color: "rgba(255,255,255,0.45)",
                letterSpacing: "0.42em",
                textTransform: "uppercase",
              }}
            >
              {tagline}
            </div>
          </MaskReveal>
        </div>
      </div>
      <Vignette intensity={0.7} />
      <FadeOut />
    </AbsoluteFill>
  );
};
