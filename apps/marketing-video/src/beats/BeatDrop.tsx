import React from "react";
import {
  AbsoluteFill,
  interpolate,
  useCurrentFrame,
  Easing,
} from "remotion";
import { COLORS, TYPE } from "@frameos/brand";
import { GrainNoise, ImpactFlash, ScreenShake } from "../primitives";

export const BeatDrop: React.FC = () => {
  const frame = useCurrentFrame();

  const scale = interpolate(frame, [4, 10, 16], [1.6, 0.9, 1.0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.bezier(0.16, 1, 0.3, 1),
  });
  const textOpacity = interpolate(frame, [4, 8], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const ab = interpolate(frame, [4, 10, 18], [22, 6, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const blink = Math.floor(frame / 6) % 2 === 0 ? 1 : 0;
  const cursorOpacity = interpolate(frame, [16, 22], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  return (
    <AbsoluteFill style={{ background: "#040407" }}>
      <div
        style={{
          position: "absolute",
          inset: 0,
          background:
            "radial-gradient(ellipse 60% 50% at 50% 50%, rgba(60,30,90,0.4) 0%, transparent 70%)",
        }}
      />
      <ScreenShake triggerFrame={4} durationFrames={14} amount={18}>
        <AbsoluteFill
          style={{ alignItems: "center", justifyContent: "center" }}
        >
          <div
            style={{
              fontFamily: TYPE.mono.family,
              fontSize: 200,
              fontWeight: 700,
              letterSpacing: "-0.04em",
              color: "rgba(255,255,255,0.98)",
              transform: `scale(${scale})`,
              opacity: textOpacity,
              textShadow: `
                ${ab}px 0 0 ${COLORS.accent},
                ${-ab}px 0 0 rgba(56,189,248,0.85),
                0 0 80px rgba(167,139,250,0.5)
              `,
              display: "flex",
              alignItems: "center",
            }}
          >
            <span>/auto-edit</span>
            <span
              style={{
                display: "inline-block",
                width: 10,
                height: 160,
                background: COLORS.accent,
                marginLeft: 14,
                opacity: cursorOpacity * blink,
                boxShadow: `0 0 30px ${COLORS.accent}`,
              }}
            />
          </div>
        </AbsoluteFill>
      </ScreenShake>
      <ImpactFlash startFrame={4} durationFrames={5} peakAlpha={0.9} />
      <ImpactFlash startFrame={26} durationFrames={4} peakAlpha={0.7} />
      <GrainNoise opacity={0.08} />
    </AbsoluteFill>
  );
};
