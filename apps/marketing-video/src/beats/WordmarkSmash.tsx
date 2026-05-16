import React from "react";
import {
  AbsoluteFill,
  interpolate,
  useCurrentFrame,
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

  const scale = interpolate(frame, [0, 5, 12], [1.65, 0.93, 1.0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.bezier(0.16, 1, 0.3, 1),
  });
  const opacity = interpolate(frame, [0, 5], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const ab = interpolate(frame, [0, 8, 22], [24, 6, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const taglineOpacity = interpolate(frame, [22, 32], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.bezier(0.22, 1, 0.36, 1),
  });
  const taglineLift = interpolate(frame, [22, 32], [14, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.bezier(0.22, 1, 0.36, 1),
  });

  return (
    <AbsoluteFill style={{ background: "#040407" }}>
      <IntelligenceBackdrop intensity={0.75} />
      <ScreenShake triggerFrame={0} durationFrames={14} amount={20}>
        <AbsoluteFill
          style={{
            alignItems: "center",
            justifyContent: "center",
            flexDirection: "column",
            gap: 48,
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
              transform: `scale(${scale})`,
              opacity,
              textShadow: `
                ${ab}px 0 0 ${COLORS.accent},
                ${-ab}px 0 0 rgba(56,189,248,0.85),
                0 0 60px rgba(167,139,250,0.4),
                0 0 140px rgba(139,92,246,0.25)
              `,
            }}
          >
            {wordmark}
          </div>
          <div
            style={{
              fontFamily: TYPE.mono.family,
              fontSize: 22,
              color: "rgba(255,255,255,0.75)",
              letterSpacing: "0.38em",
              textTransform: "uppercase",
              opacity: taglineOpacity,
              transform: `translateY(${taglineLift}px)`,
              textShadow: `0 0 18px rgba(167,139,250,0.5)`,
              textAlign: "center",
              maxWidth: 1280,
              lineHeight: 1.4,
            }}
          >
            {tagline}
          </div>
        </AbsoluteFill>
      </ScreenShake>
      <ImpactFlash startFrame={0} durationFrames={5} peakAlpha={0.9} />
      <GrainNoise opacity={0.06} />
    </AbsoluteFill>
  );
};
