import React from "react";
import { AbsoluteFill, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { COLORS, TYPE } from "@frameos/brand";
import {
  GrainNoise,
  IntelligenceBackdrop,
  LensFlare,
  LightLeak,
  LightOrbs,
  WordByWord,
} from "../primitives";

interface WordmarkOutroProps {
  wordmark: string;
  tagline: string;
}

export const WordmarkOutro: React.FC<WordmarkOutroProps> = ({
  wordmark,
  tagline,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const wordmarkSpr = spring({
    frame,
    fps,
    config: { damping: 18, stiffness: 130, mass: 0.65 },
  });

  const pulse = 1 + Math.sin(frame / 14) * 0.005;

  const ctaSpr = spring({
    frame: Math.max(0, frame - 72),
    fps,
    config: { damping: 18, stiffness: 130, mass: 0.6 },
  });

  const arrowDrift = Math.sin(frame / 12) * 5;

  return (
    <AbsoluteFill style={{ background: "#06070b" }}>
      <IntelligenceBackdrop intensity={0.55} />
      <LightLeak intensity={0.55} speed={0.4} />
      <LightOrbs count={20} seed="outro" hue="rgba(196,132,252" maxRadius={11} />
      <LensFlare
        x={0.5}
        y={0.42}
        startFrame={6}
        durationFrames={140}
        intensity={0.55}
        hue1="rgba(196,132,252"
        hue2="rgba(244,114,182"
      />
      <AbsoluteFill
        style={{
          alignItems: "center",
          justifyContent: "center",
          flexDirection: "column",
          gap: 52,
        }}
      >
        <div
          style={{
            fontFamily: TYPE.display.family,
            fontSize: 240,
            fontWeight: 700,
            letterSpacing: "-0.055em",
            lineHeight: 0.95,
            color: "rgba(248,248,250,0.98)",
            opacity: wordmarkSpr,
            transform: `scale(${(0.95 + 0.05 * wordmarkSpr) * pulse})`,
            textShadow: `
              0 0 30px rgba(167,139,250,0.32),
              0 0 90px rgba(139,92,246,0.18)
            `,
            willChange: "transform, opacity",
          }}
        >
          {wordmark}
        </div>
        <div
          style={{
            fontFamily: TYPE.mono.family,
            fontSize: 18,
            color: "rgba(255,255,255,0.65)",
            letterSpacing: "0.34em",
            textTransform: "uppercase",
            textAlign: "center",
            maxWidth: 1200,
            lineHeight: 1.4,
          }}
        >
          <WordByWord
            text={tagline}
            startFrame={26}
            staggerFrames={4}
          />
        </div>
        <div
          style={{
            opacity: ctaSpr,
            transform: `translateY(${(1 - ctaSpr) * 14}px) scale(${0.96 + 0.04 * ctaSpr})`,
            marginTop: 24,
            padding: "20px 44px",
            borderRadius: 100,
            background: "rgba(255,255,255,0.98)",
            color: "#0a0612",
            fontFamily: TYPE.display.family,
            fontSize: 28,
            fontWeight: 700,
            letterSpacing: "-0.015em",
            display: "flex",
            alignItems: "center",
            gap: 16,
            boxShadow: `
              0 24px 60px -20px rgba(167,139,250,0.5),
              0 0 50px rgba(255,255,255,0.18),
              inset 0 -2px 0 rgba(0,0,0,0.08)
            `,
          }}
        >
          <span>join the waitlist</span>
          <span
            style={{
              display: "inline-flex",
              alignItems: "center",
              color: COLORS.accent,
              transform: `translateX(${arrowDrift}px)`,
            }}
          >
            →
          </span>
        </div>
      </AbsoluteFill>
      <div
        style={{
          position: "absolute",
          bottom: 56,
          left: 0,
          right: 0,
          textAlign: "center",
          fontFamily: TYPE.mono.family,
          fontSize: 14,
          color: "rgba(255,255,255,0.35)",
          letterSpacing: "0.32em",
          textTransform: "uppercase",
          opacity: ctaSpr,
        }}
      >
        frameos.io
      </div>
      <GrainNoise opacity={0.04} />
    </AbsoluteFill>
  );
};
