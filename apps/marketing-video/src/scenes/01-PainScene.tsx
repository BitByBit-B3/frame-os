import React from "react";
import {
  AbsoluteFill,
  interpolate,
  random,
  useCurrentFrame,
  useVideoConfig,
  Easing,
} from "remotion";
import { COLORS, ENTRANCE, TYPE, loadBrandFonts } from "@frameos/brand";
import { CameraPush, FilmGrain } from "../primitives";

loadBrandFonts();

interface PainSceneProps {
  caption: string;
}

const ChaosStrips: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const stripCount = 40;
  return (
    <>
      {Array.from({ length: stripCount }).map((_, i) => {
        const seedX = random(`x${i}`);
        const seedY = random(`y${i}`);
        const seedH = random(`h${i}`);
        const seedR = random(`r${i}`);
        const startFrame = Math.floor(seedY * fps * 2);
        const t = interpolate(frame, [startFrame, startFrame + 20], [0, 1], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
          easing: Easing.bezier(
            ENTRANCE[0],
            ENTRANCE[1],
            ENTRANCE[2],
            ENTRANCE[3],
          ),
        });
        const hue = Math.floor(seedH * 360);
        return (
          <div
            key={i}
            style={{
              position: "absolute",
              left: `${seedX * 90}%`,
              top: `${seedY * 90}%`,
              width: 200,
              height: 36,
              transform: `rotate(${(seedR - 0.5) * 24}deg) translateY(${(1 - t) * 60}px) scale(${0.6 + t * 0.4})`,
              opacity: t * 0.85,
              background: `linear-gradient(135deg, hsl(${hue} 35% 22%), hsl(${(hue + 40) % 360} 35% 14%))`,
              border: "1px solid rgba(255,255,255,0.06)",
              filter: "saturate(0.4)",
              borderRadius: 4,
            }}
          />
        );
      })}
    </>
  );
};

const Tag: React.FC<{ caption: string }> = ({ caption }) => {
  const frame = useCurrentFrame();
  const opacity = interpolate(frame, [0, 18], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.bezier(
      ENTRANCE[0],
      ENTRANCE[1],
      ENTRANCE[2],
      ENTRANCE[3],
    ),
  });
  return (
    <div
      style={{
        position: "absolute",
        bottom: 80,
        left: 0,
        right: 0,
        textAlign: "center",
        fontFamily: TYPE.mono.family,
        fontSize: 22,
        color: COLORS.muted,
        letterSpacing: "0.08em",
        opacity,
      }}
    >
      {caption}
    </div>
  );
};

const Crash: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const triggerFrame = fps * 7;
  if (frame < triggerFrame) return null;
  const opacity = interpolate(
    frame,
    [triggerFrame, triggerFrame + 6],
    [0, 1],
    { extrapolateRight: "clamp", extrapolateLeft: "clamp" },
  );
  return (
    <div
      style={{
        position: "absolute",
        top: "48%",
        left: 0,
        right: 0,
        textAlign: "center",
        fontFamily: TYPE.mono.family,
        fontSize: 28,
        color: "#ff5e5e",
        letterSpacing: "0.04em",
        opacity,
      }}
    >
      Premiere has crashed.
    </div>
  );
};

const CameraShake: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const shakeStart = fps * 5;
  const amount = interpolate(frame, [shakeStart, shakeStart + 30], [0, 6], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const dx = (random(`sx${frame}`) - 0.5) * amount;
  const dy = (random(`sy${frame}`) - 0.5) * amount;
  return (
    <div
      style={{
        width: "100%",
        height: "100%",
        transform: `translate3d(${dx}px, ${dy}px, 0)`,
      }}
    >
      {children}
    </div>
  );
};

export const PainScene: React.FC<PainSceneProps> = ({ caption }) => {
  return (
    <AbsoluteFill style={{ background: COLORS.bg }}>
      <CameraShake>
        <CameraPush from={1} to={1.12} yDrift={-12}>
          <ChaosStrips />
        </CameraPush>
      </CameraShake>
      <Tag caption={caption} />
      <Crash />
      <FilmGrain opacity={0.1} />
    </AbsoluteFill>
  );
};
