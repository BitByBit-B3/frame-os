import React from "react";
import { AbsoluteFill, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { COLORS, TYPE } from "@frameos/brand";
import { CharByChar, GrainNoise, WordByWord } from "../primitives";

export const ColdOpen: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const containerSpr = spring({
    frame,
    fps,
    config: { damping: 18, stiffness: 130, mass: 0.6 },
  });
  const exit = spring({
    frame: Math.max(0, frame - 78),
    fps,
    config: { damping: 22, stiffness: 130, mass: 0.6 },
  });
  const opacity = containerSpr * (1 - exit);
  const lift = (1 - containerSpr) * 12;

  return (
    <AbsoluteFill style={{ background: "#06070b" }}>
      <div
        style={{
          position: "absolute",
          inset: 0,
          background:
            "radial-gradient(ellipse 60% 40% at 50% 50%, rgba(40,28,68,0.35) 0%, transparent 70%)",
        }}
      />
      <AbsoluteFill
        style={{
          alignItems: "center",
          justifyContent: "center",
          flexDirection: "column",
          gap: 40,
        }}
      >
        <div
          style={{
            opacity,
            transform: `translateY(${lift}px)`,
            fontFamily: TYPE.mono.family,
            fontSize: 72,
            fontWeight: 500,
            color: "rgba(245,245,247,0.96)",
            letterSpacing: "-0.02em",
            display: "flex",
            alignItems: "center",
            gap: 24,
          }}
        >
          <span style={{ color: COLORS.muted, fontSize: 60 }}>$</span>
          <CharByChar
            text="frameos"
            startFrame={6}
            charsPerSecond={20}
            fps={fps}
            caretColor={COLORS.accent}
            style={{ color: "rgba(245,245,247,0.98)" }}
          />
        </div>
        <div
          style={{
            opacity: opacity * 0.85,
            fontFamily: TYPE.display.family,
            fontSize: 26,
            fontWeight: 400,
            color: "rgba(255,255,255,0.5)",
            letterSpacing: "0.04em",
            maxWidth: 1200,
            textAlign: "center",
            lineHeight: 1.4,
          }}
        >
          <WordByWord
            text="the operating system for ai native video editing"
            startFrame={42}
            staggerFrames={3}
          />
        </div>
      </AbsoluteFill>
      <GrainNoise opacity={0.05} />
    </AbsoluteFill>
  );
};
