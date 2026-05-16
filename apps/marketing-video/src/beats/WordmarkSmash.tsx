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
  GrainNoise,
  ImpactFlash,
  IntelligenceBackdrop,
  ScreenShake,
} from "../primitives";

interface WordmarkSmashProps {
  wordmark: string;
  tagline: string;
}

export const WordmarkSmash: React.FC<WordmarkSmashProps> = ({
  wordmark,
  tagline,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const spr = spring({
    frame: Math.max(0, frame - 2),
    fps,
    config: { damping: 10, stiffness: 200, mass: 0.6 },
  });
  const scale = 0.74 + (1.0 - 0.74) * spr;
  const lift = (1 - spr) * 30;
  const motionBlur = Math.max(0, 30 - (frame - 2) * 2.4);
  const ab = 32 * Math.exp(-Math.max(0, frame - 2) / 8);
  const opacity = Math.min(1, Math.max(0, frame - 2) / 2.4);

  const breath = 1 + Math.sin(frame / 18) * 0.003;

  const taglineSpr = spring({
    frame: Math.max(0, frame - 24),
    fps,
    config: { damping: 16, stiffness: 110, mass: 0.6 },
  });
  const taglineOpacity = Math.min(
    1,
    Math.max(0, (frame - 24) / 6),
  );
  const taglineLift = (1 - taglineSpr) * 18;

  const finalFade = interpolate(frame, [55, 60], [1, 0.8], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.bezier(0.4, 0, 0.6, 1),
  });

  return (
    <AbsoluteFill style={{ background: "#040407" }}>
      <IntelligenceBackdrop intensity={0.78} />
      <ScreenShake triggerFrame={2} durationFrames={18} amount={24} frequency={0.7}>
        <AbsoluteFill
          style={{
            alignItems: "center",
            justifyContent: "center",
            flexDirection: "column",
            gap: 56,
          }}
        >
          <div
            style={{
              fontFamily: TYPE.display.family,
              fontSize: 320,
              fontWeight: 900,
              letterSpacing: "-0.06em",
              lineHeight: 0.9,
              color: "rgba(255,255,255,0.98)",
              transform: `translate3d(0, ${lift}px, 0) scale(${scale * breath})`,
              opacity: opacity * finalFade,
              filter: motionBlur > 0.4 ? `blur(${motionBlur}px)` : "none",
              textShadow: `
                ${ab}px 0 0 ${COLORS.accent},
                ${-ab}px 0 0 rgba(56,189,248,0.85),
                0 0 ${72 + ab * 5}px rgba(167,139,250,0.45),
                0 0 200px rgba(139,92,246,0.22)
              `,
              willChange: "transform, filter",
            }}
          >
            {wordmark}
          </div>
          <div
            style={{
              fontFamily: TYPE.mono.family,
              fontSize: 22,
              color: "rgba(255,255,255,0.78)",
              letterSpacing: "0.4em",
              textTransform: "uppercase",
              opacity: taglineOpacity,
              transform: `translateY(${taglineLift}px)`,
              textShadow: `0 0 20px rgba(167,139,250,0.55)`,
              textAlign: "center",
              maxWidth: 1280,
              lineHeight: 1.4,
            }}
          >
            {tagline}
          </div>
        </AbsoluteFill>
      </ScreenShake>
      <ImpactFlash startFrame={2} durationFrames={11} peakAlpha={0.95} />
      <GrainNoise opacity={0.06} />
    </AbsoluteFill>
  );
};
