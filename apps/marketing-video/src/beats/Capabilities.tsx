import React from "react";
import { AbsoluteFill, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { COLORS, TYPE } from "@frameos/brand";
import { GrainNoise, IntelligenceBackdrop, WordByWord } from "../primitives";

const FEATURES = [
  { label: "auto-cut", sub: "47 → 8 clips" },
  { label: "b-roll", sub: "veo 3 generated" },
  { label: "color grade", sub: "cinematic lut" },
  { label: "score", sub: "gemini · 92 bpm" },
  { label: "thumbnail", sub: "selected" },
  { label: "captions", sub: "synced" },
];

const FeatureCard: React.FC<{
  label: string;
  sub: string;
  index: number;
  frame: number;
  fps: number;
}> = ({ label, sub, index, frame, fps }) => {
  const spr = spring({
    frame: Math.max(0, frame - index * 7),
    fps,
    config: { damping: 18, stiffness: 130, mass: 0.6 },
  });
  return (
    <div
      style={{
        opacity: spr,
        transform: `translateY(${(1 - spr) * 18}px) scale(${0.96 + 0.04 * spr})`,
        padding: "26px 32px",
        minWidth: 220,
        borderRadius: 14,
        background:
          "linear-gradient(180deg, rgba(28,22,42,0.85) 0%, rgba(16,12,28,0.85) 100%)",
        border: "1px solid rgba(255,255,255,0.08)",
        boxShadow: `
          0 24px 60px -20px rgba(0,0,0,0.6),
          0 0 0 1px rgba(255,255,255,0.03),
          inset 0 1px 0 rgba(255,255,255,0.08)
        `,
        backdropFilter: "blur(20px) saturate(1.3)",
        textAlign: "left",
      }}
    >
      <div
        style={{
          width: 8,
          height: 8,
          borderRadius: "50%",
          background: COLORS.accent,
          boxShadow: `0 0 16px ${COLORS.accent}`,
          marginBottom: 16,
        }}
      />
      <div
        style={{
          fontFamily: TYPE.display.family,
          fontSize: 26,
          fontWeight: 600,
          color: "rgba(255,255,255,0.95)",
          letterSpacing: "-0.02em",
          marginBottom: 6,
        }}
      >
        {label}
      </div>
      <div
        style={{
          fontFamily: TYPE.mono.family,
          fontSize: 12,
          color: "rgba(255,255,255,0.45)",
          letterSpacing: "0.16em",
          textTransform: "uppercase",
        }}
      >
        {sub}
      </div>
    </div>
  );
};

export const Capabilities: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  return (
    <AbsoluteFill style={{ background: "#06070b" }}>
      <IntelligenceBackdrop intensity={0.55} />
      <AbsoluteFill
        style={{
          alignItems: "center",
          justifyContent: "center",
          flexDirection: "column",
          gap: 60,
        }}
      >
        <div
          style={{
            fontFamily: TYPE.display.family,
            fontSize: 56,
            fontWeight: 600,
            color: "rgba(255,255,255,0.98)",
            letterSpacing: "-0.035em",
            lineHeight: 1.05,
            textAlign: "center",
            maxWidth: 1400,
          }}
        >
          <WordByWord
            text="every cut, every grade, every score."
            startFrame={0}
            staggerFrames={4}
          />
        </div>
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(3, 1fr)",
            gap: 24,
            maxWidth: 1500,
          }}
        >
          {FEATURES.map((f, i) => (
            <FeatureCard
              key={i}
              label={f.label}
              sub={f.sub}
              index={i}
              frame={Math.max(0, frame - 32)}
              fps={fps}
            />
          ))}
        </div>
      </AbsoluteFill>
      <GrainNoise opacity={0.04} />
    </AbsoluteFill>
  );
};
