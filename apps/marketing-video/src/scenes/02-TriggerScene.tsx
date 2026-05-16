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
  GlassPanel,
  Nebula,
  NeonText,
  Particles,
  ScanLines,
  SynthGrid,
} from "../primitives";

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
  const cursorOn = Math.floor(frame / 10) % 2 === 0;
  return (
    <div
      style={{
        fontFamily: TYPE.mono.family,
        fontSize: 92,
        fontWeight: 500,
        letterSpacing: "-0.02em",
        display: "flex",
        alignItems: "center",
      }}
    >
      <NeonText text={text.slice(0, charsShown)} color={COLORS.fg} />
      <span
        style={{
          display: "inline-block",
          width: 6,
          height: 80,
          background: COLORS.accent,
          marginLeft: 10,
          opacity: cursorOn ? 1 : 0,
          boxShadow: `0 0 18px ${COLORS.accent}, 0 0 40px ${COLORS.accentGlow}`,
        }}
      />
    </div>
  );
};

const HorizonLaser: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps, width } = useVideoConfig();
  const start = fps * 2.1;
  const t = interpolate(frame, [start, start + 22], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.bezier(ENTRANCE[0], ENTRANCE[1], ENTRANCE[2], ENTRANCE[3]),
  });
  const fade = interpolate(frame, [start + 32, start + 70], [1, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.bezier(EXIT[0], EXIT[1], EXIT[2], EXIT[3]),
  });
  return (
    <>
      <div
        style={{
          position: "absolute",
          top: "50%",
          left: 0,
          width: width * t,
          height: 3,
          background: COLORS.fg,
          boxShadow: `0 0 24px ${COLORS.accent}, 0 0 60px ${COLORS.accent}, 0 0 140px ${COLORS.accentGlow}`,
          opacity: fade,
          transformOrigin: "left center",
        }}
      />
      <div
        style={{
          position: "absolute",
          inset: 0,
          background: `radial-gradient(ellipse 60% 30% at ${t * 100}% 50%, ${COLORS.accentGlow} 0%, transparent 70%)`,
          opacity: fade * 0.9,
          mixBlendMode: "screen",
        }}
      />
    </>
  );
};

const ImpactFlash: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const start = fps * 1.95;
  const o = interpolate(frame, [start, start + 4, start + 18], [0, 1, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  return (
    <div
      style={{
        position: "absolute",
        inset: 0,
        background:
          "radial-gradient(circle at 50% 50%, rgba(255,255,255,0.7) 0%, rgba(139,92,246,0.4) 30%, transparent 65%)",
        opacity: o,
        mixBlendMode: "screen",
        pointerEvents: "none",
      }}
    />
  );
};

export const TriggerScene: React.FC<TriggerSceneProps> = ({ command }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const cardLift = interpolate(frame, [0, fps * 0.8], [40, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.bezier(ENTRANCE[0], ENTRANCE[1], ENTRANCE[2], ENTRANCE[3]),
  });
  const cardOpacity = interpolate(frame, [0, fps * 0.6], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  return (
    <AbsoluteFill style={{ background: COLORS.bg, perspective: "1600px" }}>
      <Nebula variant="trigger" />
      <SynthGrid intensity={1.1} speed={1.6} />
      <Particles count={50} seed="trig" />
      <AbsoluteFill
        style={{
          alignItems: "center",
          justifyContent: "center",
          transformStyle: "preserve-3d",
        }}
      >
        <div
          style={{
            transform: `translateY(${cardLift}px)`,
            opacity: cardOpacity,
            transformStyle: "preserve-3d",
          }}
        >
          <GlassPanel
            rotateX={6}
            width={780}
            height={210}
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              padding: "0 40px",
            }}
          >
            <TypewriterCommand text={command} />
          </GlassPanel>
        </div>
      </AbsoluteFill>
      <ImpactFlash />
      <HorizonLaser />
      <ScanLines opacity={0.07} />
    </AbsoluteFill>
  );
};
