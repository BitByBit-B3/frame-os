import React from "react";
import {
  AbsoluteFill,
  interpolate,
  random,
  Sequence,
  useCurrentFrame,
  Easing,
} from "remotion";
import { TYPE } from "@frameos/brand";
import { GrainNoise } from "../primitives";

const CUT = 18;

const ChaosTimeline: React.FC = () => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill style={{ background: "#080a10" }}>
      <div
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          top: "30%",
          bottom: "30%",
          padding: "0 60px",
          display: "flex",
          flexDirection: "column",
          gap: 12,
          justifyContent: "center",
        }}
      >
        {Array.from({ length: 6 }).map((_, row) => (
          <div
            key={row}
            style={{
              display: "flex",
              gap: 4,
              height: 36,
              transform: `translateX(${Math.sin((frame + row * 4) / 3) * 12}px)`,
            }}
          >
            {Array.from({ length: 28 }).map((_, i) => {
              const hue = (i * 17 + row * 53) % 360;
              const seed = random(`c${row}${i}`);
              return (
                <div
                  key={i}
                  style={{
                    width: 28 + (seed * 18),
                    background: `linear-gradient(135deg, hsl(${hue} 40% 32%) 0%, hsl(${hue} 50% 18%) 100%)`,
                    borderRadius: 2,
                    border: "1px solid rgba(255,255,255,0.05)",
                    opacity: 0.7,
                  }}
                />
              );
            })}
          </div>
        ))}
      </div>
      <div
        style={{
          position: "absolute",
          left: "12%",
          top: "12%",
          fontFamily: TYPE.mono.family,
          fontSize: 14,
          color: "rgba(255,255,255,0.5)",
          letterSpacing: "0.2em",
          textTransform: "uppercase",
        }}
      >
        timeline · 6h 14m · unsaved
      </div>
    </AbsoluteFill>
  );
};

const ErrorToast: React.FC = () => {
  const frame = useCurrentFrame();
  const slide = interpolate(frame, [0, 6], [40, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.bezier(0.22, 1, 0.36, 1),
  });
  return (
    <AbsoluteFill style={{ background: "#0a0608" }}>
      <div
        style={{
          position: "absolute",
          top: "50%",
          left: "50%",
          transform: `translate(-50%, calc(-50% + ${slide}px))`,
          padding: "24px 32px",
          borderRadius: 14,
          background: "rgba(40,12,12,0.92)",
          border: "1px solid rgba(248,113,113,0.4)",
          boxShadow:
            "0 30px 80px -20px rgba(248,113,113,0.4), inset 0 1px 0 rgba(255,255,255,0.06)",
          fontFamily: TYPE.display.family,
          fontSize: 28,
          color: "rgba(254,202,202,0.95)",
          letterSpacing: "-0.01em",
          display: "flex",
          alignItems: "center",
          gap: 16,
        }}
      >
        <span
          style={{
            width: 14,
            height: 14,
            borderRadius: "50%",
            background: "#f87171",
            boxShadow: "0 0 18px #f87171",
          }}
        />
        project file is corrupted.
      </div>
    </AbsoluteFill>
  );
};

const CursorFrenzy: React.FC = () => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill style={{ background: "#06080c" }}>
      <div
        style={{
          position: "absolute",
          inset: 0,
          background:
            "radial-gradient(ellipse 60% 40% at 50% 50%, rgba(30,30,40,0.5) 0%, transparent 70%)",
        }}
      />
      {Array.from({ length: 8 }).map((_, i) => {
        const sx = random(`cx${i}`);
        const sy = random(`cy${i}`);
        const speed = 0.4 + random(`cs${i}`) * 0.8;
        const x = ((sx * 100 + (frame * speed * 4)) % 100);
        const y = sy * 100;
        return (
          <svg
            key={i}
            width="22"
            height="22"
            viewBox="0 0 24 24"
            style={{
              position: "absolute",
              left: `${x}%`,
              top: `${y}%`,
              transform: `rotate(${(sx - 0.5) * 20}deg)`,
              opacity: 0.85,
            }}
          >
            <path
              d="M5 2 L5 18 L9 14 L11.5 20 L14 19 L11.5 13 L17 13 Z"
              fill="white"
              stroke="black"
              strokeWidth="1.2"
            />
          </svg>
        );
      })}
      <div
        style={{
          position: "absolute",
          bottom: "20%",
          left: 0,
          right: 0,
          textAlign: "center",
          fontFamily: TYPE.mono.family,
          fontSize: 16,
          color: "rgba(255,255,255,0.45)",
          letterSpacing: "0.3em",
          textTransform: "uppercase",
        }}
      >
        ctrl+z · ctrl+z · ctrl+z
      </div>
    </AbsoluteFill>
  );
};

const UghCard: React.FC = () => {
  return (
    <AbsoluteFill
      style={{
        background: "#040406",
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <div
        style={{
          fontFamily: TYPE.display.family,
          fontSize: 140,
          fontWeight: 900,
          color: "rgba(255,255,255,0.85)",
          letterSpacing: "-0.06em",
        }}
      >
        ugh.
      </div>
    </AbsoluteFill>
  );
};

export const ProblemFlash: React.FC = () => {
  return (
    <AbsoluteFill>
      <Sequence from={0} durationInFrames={CUT} layout="none">
        <ChaosTimeline />
      </Sequence>
      <Sequence from={CUT} durationInFrames={CUT} layout="none">
        <ErrorToast />
      </Sequence>
      <Sequence from={CUT * 2} durationInFrames={CUT} layout="none">
        <CursorFrenzy />
      </Sequence>
      <Sequence from={CUT * 3} durationInFrames={CUT} layout="none">
        <UghCard />
      </Sequence>
      <GrainNoise opacity={0.08} />
    </AbsoluteFill>
  );
};
