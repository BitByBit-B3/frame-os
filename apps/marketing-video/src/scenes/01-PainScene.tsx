import React from "react";
import {
  AbsoluteFill,
  interpolate,
  random,
  useCurrentFrame,
  useVideoConfig,
  Easing,
} from "remotion";
import { TYPE, loadBrandFonts } from "@frameos/brand";
import { FloorShadow, KeyLight, SlowPush, Vignette } from "../primitives";

loadBrandFonts();

interface PainSceneProps {
  caption: string;
}

// Apple-style: one hero element (a "project file"), slow camera push,
// caption far below in tiny mono. The element fractures at the climax
// instead of a chaotic confetti of clips.
const ProjectFile: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const fracTime = fps * 5.8;
  const fracProgress = interpolate(frame, [fracTime, fracTime + 36], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.bezier(0.4, 0, 0.6, 1),
  });
  const wobble = interpolate(frame, [fps * 3.5, fps * 5.5], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const wobbleX = (random(`wx${frame}`) - 0.5) * wobble * 3;
  const wobbleY = (random(`wy${frame}`) - 0.5) * wobble * 3;

  const fragments = [
    { dx: -180, dy: -120, rot: -18 },
    { dx: 160, dy: -100, rot: 22 },
    { dx: -120, dy: 140, rot: -28 },
    { dx: 200, dy: 160, rot: 14 },
    { dx: 0, dy: -200, rot: 6 },
    { dx: 0, dy: 220, rot: -8 },
  ];

  return (
    <div
      style={{
        position: "relative",
        width: 320,
        height: 200,
        transform: `translate(${wobbleX}px, ${wobbleY}px)`,
      }}
    >
      {/* Base file shape (fades when fragments separate) */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          borderRadius: 4,
          background:
            "linear-gradient(135deg, #2a2a30 0%, #18181c 60%, #0e0e12 100%)",
          border: "1px solid rgba(255,255,255,0.10)",
          boxShadow:
            "0 30px 60px -20px rgba(0,0,0,0.9), inset 0 1px 0 rgba(255,255,255,0.06)",
          opacity: 1 - fracProgress,
        }}
      />
      {/* "Timeline strip" inside the file */}
      <div
        style={{
          position: "absolute",
          left: 16,
          right: 16,
          top: 24,
          height: 32,
          background:
            "linear-gradient(90deg, #3a3a44 0%, #2a2a34 50%, #1a1a24 100%)",
          borderRadius: 2,
          opacity: 1 - fracProgress,
        }}
      />
      <div
        style={{
          position: "absolute",
          left: 16,
          right: 16,
          top: 64,
          height: 4,
          background: "rgba(255,255,255,0.06)",
          opacity: 1 - fracProgress,
        }}
      />
      <div
        style={{
          position: "absolute",
          left: 16,
          right: 16,
          top: 76,
          height: 4,
          background: "rgba(255,255,255,0.04)",
          opacity: 1 - fracProgress,
        }}
      />
      {/* Filename label */}
      <div
        style={{
          position: "absolute",
          left: 16,
          bottom: 14,
          fontFamily: TYPE.mono.family,
          fontSize: 12,
          color: "rgba(255,255,255,0.45)",
          letterSpacing: "0.06em",
          opacity: 1 - fracProgress,
        }}
      >
        VLOG_FINAL_FINAL_v47.prproj
      </div>

      {/* Fragments that scatter outward */}
      {fragments.map((f, i) => (
        <div
          key={i}
          style={{
            position: "absolute",
            inset: 0,
            transform: `translate(${f.dx * fracProgress}px, ${f.dy * fracProgress}px) rotate(${f.rot * fracProgress}deg)`,
            opacity: fracProgress > 0.05 ? 1 - fracProgress * 0.7 : 0,
            background:
              "linear-gradient(135deg, #2a2a30 0%, #18181c 60%, #0e0e12 100%)",
            borderRadius: 4,
            border: "1px solid rgba(248,113,113,0.2)",
            clipPath:
              i === 0
                ? "polygon(0 0, 60% 0, 40% 100%, 0 100%)"
                : i === 1
                  ? "polygon(60% 0, 100% 0, 100% 60%, 80% 100%, 40% 100%)"
                  : i === 2
                    ? "polygon(0 0, 30% 0, 50% 100%, 0 100%)"
                    : i === 3
                      ? "polygon(70% 20%, 100% 0, 100% 100%, 50% 100%)"
                      : i === 4
                        ? "polygon(20% 0, 80% 0, 60% 50%, 40% 50%)"
                        : "polygon(40% 50%, 60% 50%, 80% 100%, 20% 100%)",
          }}
        />
      ))}
    </div>
  );
};

const Caption: React.FC<{ text: string }> = ({ text }) => {
  const frame = useCurrentFrame();
  const opacity = interpolate(frame, [0, 30], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.bezier(0.22, 1, 0.36, 1),
  });
  return (
    <div
      style={{
        position: "absolute",
        bottom: 100,
        left: 0,
        right: 0,
        textAlign: "center",
        fontFamily: TYPE.mono.family,
        fontSize: 16,
        color: "rgba(255,255,255,0.4)",
        letterSpacing: "0.22em",
        textTransform: "uppercase",
        opacity,
      }}
    >
      {text}
    </div>
  );
};

const CrashCard: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const trig = fps * 7.0;
  if (frame < trig) return null;
  const t = interpolate(frame, [trig, trig + 14], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.bezier(0.22, 1, 0.36, 1),
  });
  return (
    <div
      style={{
        position: "absolute",
        top: "62%",
        left: "50%",
        transform: `translate(-50%, ${(1 - t) * 24}px)`,
        opacity: t,
        padding: "14px 22px",
        borderRadius: 10,
        background: "rgba(20,8,8,0.85)",
        backdropFilter: "blur(20px)",
        border: "1px solid rgba(248,113,113,0.28)",
        boxShadow: "0 24px 60px -20px rgba(0,0,0,0.85)",
        fontFamily: TYPE.display.family,
        fontSize: 18,
        color: "rgba(254,202,202,0.95)",
        letterSpacing: "0.02em",
        display: "flex",
        alignItems: "center",
        gap: 12,
      }}
    >
      <span
        style={{
          width: 8,
          height: 8,
          borderRadius: "50%",
          background: "#f87171",
          boxShadow: "0 0 12px #f87171",
        }}
      />
      Premiere has stopped responding.
    </div>
  );
};

export const PainScene: React.FC<PainSceneProps> = ({ caption }) => {
  return (
    <AbsoluteFill style={{ background: "#06070b" }}>
      <KeyLight x={0.22} y={-0.05} intensity={0.16} />
      <SlowPush from={1.0} to={1.06} durationSeconds={8}>
        <AbsoluteFill
          style={{ alignItems: "center", justifyContent: "center" }}
        >
          <FloorShadow y="64%" width="380px" intensity={0.85} blur={50} />
          <ProjectFile />
        </AbsoluteFill>
      </SlowPush>
      <Caption text={caption} />
      <CrashCard />
      <Vignette intensity={0.85} />
    </AbsoluteFill>
  );
};
