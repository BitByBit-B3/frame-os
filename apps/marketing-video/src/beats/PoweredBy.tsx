import React from "react";
import { AbsoluteFill, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { COLORS, TYPE } from "@frameos/brand";
import { GrainNoise, IntelligenceBackdrop } from "../primitives";

const PROVIDERS = [
  { name: "gemini", color: "rgba(167,139,250,1)" },
  { name: "veo 3", color: "rgba(245,158,11,1)" },
  { name: "claude", color: "rgba(244,114,182,1)" },
];

const ProviderChip: React.FC<{
  name: string;
  color: string;
  index: number;
  frame: number;
  fps: number;
}> = ({ name, color, index, frame, fps }) => {
  const spr = spring({
    frame: Math.max(0, frame - index * 10),
    fps,
    config: { damping: 18, stiffness: 130, mass: 0.6 },
  });
  return (
    <div
      style={{
        opacity: spr,
        transform: `translateY(${(1 - spr) * 14}px) scale(${0.94 + 0.06 * spr})`,
        padding: "20px 32px",
        borderRadius: 100,
        background: "rgba(20,18,30,0.65)",
        border: `1px solid ${color}`,
        backdropFilter: "blur(20px) saturate(1.4)",
        boxShadow: `0 20px 40px -10px ${color}, inset 0 1px 0 rgba(255,255,255,0.1)`,
        display: "flex",
        alignItems: "center",
        gap: 14,
        fontFamily: TYPE.display.family,
        fontSize: 28,
        fontWeight: 600,
        color: "rgba(255,255,255,0.95)",
        letterSpacing: "-0.02em",
      }}
    >
      <span
        style={{
          width: 10,
          height: 10,
          borderRadius: "50%",
          background: color,
          boxShadow: `0 0 14px ${color}`,
        }}
      />
      {name}
    </div>
  );
};

export const PoweredBy: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const labelSpr = spring({
    frame,
    fps,
    config: { damping: 18, stiffness: 130, mass: 0.6 },
  });
  return (
    <AbsoluteFill style={{ background: "#06070b" }}>
      <IntelligenceBackdrop intensity={0.5} />
      <AbsoluteFill
        style={{
          alignItems: "center",
          justifyContent: "center",
          flexDirection: "column",
          gap: 50,
        }}
      >
        <div
          style={{
            opacity: labelSpr,
            transform: `translateY(${(1 - labelSpr) * 12}px)`,
            fontFamily: TYPE.mono.family,
            fontSize: 14,
            color: COLORS.muted,
            letterSpacing: "0.4em",
            textTransform: "uppercase",
          }}
        >
          powered by
        </div>
        <div style={{ display: "flex", gap: 28, alignItems: "center" }}>
          {PROVIDERS.map((p, i) => (
            <ProviderChip
              key={p.name}
              name={p.name}
              color={p.color}
              index={i}
              frame={Math.max(0, frame - 12)}
              fps={fps}
            />
          ))}
        </div>
      </AbsoluteFill>
      <GrainNoise opacity={0.04} />
    </AbsoluteFill>
  );
};
