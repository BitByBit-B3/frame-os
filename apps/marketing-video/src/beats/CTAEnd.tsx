import React from "react";
import {
  AbsoluteFill,
  interpolate,
  useCurrentFrame,
  Easing,
} from "remotion";
import { COLORS, TYPE } from "@frameos/brand";
import { GrainNoise, IntelligenceBackdrop } from "../primitives";

export const CTAEnd: React.FC = () => {
  const frame = useCurrentFrame();
  const opacity = interpolate(frame, [0, 8], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.bezier(0.22, 1, 0.36, 1),
  });
  const lift = interpolate(frame, [0, 10], [16, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.bezier(0.22, 1, 0.36, 1),
  });
  const arrowSlide = interpolate(frame, [10, 22], [0, 8], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.bezier(0.42, 0, 0.58, 1),
  });
  return (
    <AbsoluteFill style={{ background: "#040407" }}>
      <IntelligenceBackdrop intensity={0.65} />
      <AbsoluteFill
        style={{
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 24,
            padding: "26px 56px",
            borderRadius: 100,
            background: "rgba(255,255,255,0.98)",
            color: "#0a0612",
            fontFamily: TYPE.display.family,
            fontSize: 42,
            fontWeight: 700,
            letterSpacing: "-0.02em",
            opacity,
            transform: `translateY(${lift}px)`,
            boxShadow: `
              0 30px 80px -20px rgba(167,139,250,0.5),
              0 0 60px rgba(255,255,255,0.2),
              inset 0 -3px 0 rgba(0,0,0,0.08)
            `,
          }}
        >
          <span>join the waitlist</span>
          <span
            style={{
              display: "inline-flex",
              alignItems: "center",
              transform: `translateX(${arrowSlide}px)`,
              color: COLORS.accent,
            }}
          >
            →
          </span>
        </div>
      </AbsoluteFill>
      <div
        style={{
          position: "absolute",
          bottom: 60,
          left: 0,
          right: 0,
          textAlign: "center",
          fontFamily: TYPE.mono.family,
          fontSize: 16,
          color: "rgba(255,255,255,0.4)",
          letterSpacing: "0.32em",
          textTransform: "uppercase",
          opacity,
        }}
      >
        frameos.io
      </div>
      <GrainNoise opacity={0.05} />
    </AbsoluteFill>
  );
};
