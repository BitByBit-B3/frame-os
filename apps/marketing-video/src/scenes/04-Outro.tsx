import React from "react";
import {
  AbsoluteFill,
  interpolate,
  useCurrentFrame,
  useVideoConfig,
  Easing,
} from "remotion";
import { COLORS, ENTRANCE, EXIT, TYPE, loadBrandFonts } from "@frameos/brand";
import {
  Nebula,
  Particles,
  ScanLines,
  SynthGrid,
  TextReveal,
} from "../primitives";

loadBrandFonts();

interface OutroProps {
  wordmark: string;
  tagline: string;
}

const SynthSun: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const rise = interpolate(frame, [0, fps * 1.5], [60, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.bezier(ENTRANCE[0], ENTRANCE[1], ENTRANCE[2], ENTRANCE[3]),
  });
  return (
    <div
      style={{
        position: "absolute",
        left: "50%",
        bottom: "32%",
        transform: `translate(-50%, ${rise}px)`,
        width: 760,
        height: 760,
        borderRadius: "50%",
        background: `
          radial-gradient(circle at 50% 55%, #fb7185 0%, ${COLORS.accent} 35%, transparent 70%)
        `,
        opacity: 0.85,
        filter: "blur(2px)",
      }}
    />
  );
};

const HorizonLine: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps, width } = useVideoConfig();
  const t = interpolate(frame, [0, fps * 0.6], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.bezier(ENTRANCE[0], ENTRANCE[1], ENTRANCE[2], ENTRANCE[3]),
  });
  return (
    <div
      style={{
        position: "absolute",
        top: "50%",
        left: "50%",
        width: width * t,
        height: 2,
        background: COLORS.fg,
        boxShadow: `0 0 24px ${COLORS.accent}, 0 0 80px ${COLORS.accent}, 0 0 160px ${COLORS.accentGlow}`,
        transform: "translate(-50%, -50%)",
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
    easing: Easing.bezier(EXIT[0], EXIT[1], EXIT[2], EXIT[3]),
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
        perspective: "1400px",
      }}
    >
      <Nebula variant="outro" />
      <SynthGrid hue="#f472b6" intensity={1.2} speed={0.6} />
      <SynthSun />
      <Particles count={60} seed="out" />
      <HorizonLine />
      <div
        style={{
          position: "relative",
          textAlign: "center",
          zIndex: 2,
          transform: "translateY(-40px)",
        }}
      >
        <div
          style={{
            position: "relative",
            display: "inline-block",
            fontFamily: TYPE.display.family,
            fontSize: 180,
            fontWeight: TYPE.display.weights.semibold,
            color: COLORS.fg,
            letterSpacing: "-0.045em",
            lineHeight: 1,
            textShadow: `
              0 0 12px ${COLORS.accent},
              0 0 32px ${COLORS.accent},
              0 0 72px ${COLORS.accentGlow},
              0 4px 0 rgba(139,92,246,0.6),
              0 8px 0 rgba(139,92,246,0.35)
            `,
            marginBottom: 40,
          }}
        >
          <TextReveal
            text={wordmark}
            startFrame={Math.floor(fps * 1.0)}
            durationFrames={fps * 0.4}
            staggerFrames={2}
          />
        </div>
        <div>
          <TextReveal
            text={tagline}
            startFrame={Math.floor(fps * 2.2)}
            durationFrames={fps * 0.5}
            staggerFrames={1}
            style={{
              fontFamily: TYPE.mono.family,
              fontSize: 22,
              color: "rgba(245,245,247,0.7)",
              letterSpacing: "0.32em",
              textTransform: "uppercase",
              textShadow: `0 0 12px ${COLORS.accentGlow}`,
            }}
          />
        </div>
      </div>
      <ScanLines opacity={0.07} />
      <FadeOut />
    </AbsoluteFill>
  );
};
