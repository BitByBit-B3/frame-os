import React from "react";
import {
  AbsoluteFill,
  interpolate,
  spring,
  useCurrentFrame,
  useVideoConfig,
  Easing,
} from "remotion";
import { COLORS, TYPE } from "@frameos/brand";
import {
  CharByChar,
  GrainNoise,
  LensFlare,
  LightBeam,
  LightLeak,
  LightOrbs,
  WordByWord,
} from "../primitives";

export const ColdOpen: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const breathOpen = interpolate(frame, [0, 14], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.bezier(0.22, 1, 0.36, 1),
  });
  const dollarSpr = spring({
    frame: Math.max(0, frame - 28),
    fps,
    config: { damping: 22, stiffness: 110, mass: 0.7 },
  });
  const commandSpr = spring({
    frame: Math.max(0, frame - 34),
    fps,
    config: { damping: 22, stiffness: 110, mass: 0.7 },
  });
  const exit = spring({
    frame: Math.max(0, frame - 112),
    fps,
    config: { damping: 22, stiffness: 120, mass: 0.6 },
  });

  const containerOpacity = breathOpen * (1 - exit);
  const containerScale = 0.97 + 0.03 * breathOpen;
  const containerY = (1 - breathOpen) * 14;

  return (
    <AbsoluteFill style={{ background: "#040407" }}>
      <div
        style={{
          position: "absolute",
          inset: 0,
          background:
            "radial-gradient(ellipse 60% 45% at 50% 55%, rgba(38,22,68,0.45) 0%, rgba(8,6,16,0.4) 60%, transparent 100%)",
        }}
      />
      <LightLeak intensity={0.7} speed={0.5} />
      <LightBeam
        angle={32}
        startFrame={0}
        sweepDurationFrames={56}
        intensity={1.2}
        width={620}
        hue="rgba(196, 132, 252"
        blur={70}
      />
      <LightBeam
        angle={-22}
        startFrame={10}
        sweepDurationFrames={64}
        intensity={0.7}
        width={420}
        hue="rgba(244, 114, 182"
        blur={90}
      />
      <LightOrbs count={30} seed="cold" hue="rgba(196,132,252" maxRadius={12} />
      <LightOrbs count={14} seed="warm" hue="rgba(244,210,180" maxRadius={9} />
      <LensFlare
        x={0.5}
        y={0.52}
        startFrame={22}
        durationFrames={80}
        intensity={1.05}
        hue1="rgba(196,132,252"
        hue2="rgba(56,189,248"
      />
      <AbsoluteFill
        style={{
          alignItems: "center",
          justifyContent: "center",
          flexDirection: "column",
          gap: 44,
          zIndex: 5,
        }}
      >
        <div
          style={{
            opacity: containerOpacity,
            transform: `translateY(${containerY}px) scale(${containerScale})`,
            fontFamily: TYPE.mono.family,
            fontSize: 76,
            fontWeight: 500,
            color: "rgba(248,248,250,0.98)",
            letterSpacing: "-0.022em",
            display: "flex",
            alignItems: "center",
            gap: 26,
            textShadow:
              "0 0 30px rgba(196,132,252,0.55), 0 0 80px rgba(167,139,250,0.32)",
            willChange: "transform, opacity",
          }}
        >
          <span
            style={{
              color: COLORS.muted,
              fontSize: 64,
              opacity: dollarSpr * 0.85,
              transform: `translateY(${(1 - dollarSpr) * 8}px)`,
              display: "inline-block",
            }}
          >
            $
          </span>
          <span
            style={{
              opacity: commandSpr,
              transform: `translateY(${(1 - commandSpr) * 8}px)`,
              display: "inline-flex",
              alignItems: "center",
            }}
          >
            <CharByChar
              text="frameos"
              startFrame={36}
              charsPerSecond={18}
              fps={fps}
              caretColor={COLORS.accent}
              style={{ color: "rgba(248,248,250,0.98)" }}
            />
          </span>
        </div>
        <div
          style={{
            opacity: containerOpacity * 0.92,
            fontFamily: TYPE.display.family,
            fontSize: 26,
            fontWeight: 400,
            color: "rgba(255,255,255,0.62)",
            letterSpacing: "0.04em",
            maxWidth: 1200,
            textAlign: "center",
            lineHeight: 1.4,
            textShadow: "0 0 24px rgba(167,139,250,0.32)",
          }}
        >
          <WordByWord
            text="the operating system for ai native video editing"
            startFrame={72}
            staggerFrames={3}
          />
        </div>
      </AbsoluteFill>
      <div
        style={{
          position: "absolute",
          inset: 0,
          background:
            "radial-gradient(ellipse 110% 90% at 50% 50%, transparent 35%, rgba(4,4,7,0.7) 100%)",
          pointerEvents: "none",
        }}
      />
      <GrainNoise opacity={0.05} />
    </AbsoluteFill>
  );
};
