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
import { Nebula, ScanLines, SynthGrid, Particles } from "../primitives";

loadBrandFonts();

interface PainSceneProps {
  caption: string;
}

const FallingClip: React.FC<{ i: number }> = ({ i }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const sx = random(`fx${i}`);
  const sz = random(`fz${i}`);
  const sr = random(`fr${i}`);
  const sh = random(`fh${i}`);
  const sdelay = random(`fd${i}`);
  const startFrame = Math.floor(sdelay * fps * 4);
  const t = interpolate(frame, [startFrame, startFrame + 36], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.bezier(ENTRANCE[0], ENTRANCE[1], ENTRANCE[2], ENTRANCE[3]),
  });
  const fallY = interpolate(t, [0, 1], [-220, 0]);
  const restY = interpolate(
    frame,
    [startFrame + 36, startFrame + 200],
    [0, 12 + sz * 24],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" },
  );
  const tiltX = (sr - 0.5) * 24;
  const tiltY = (sh - 0.5) * 36;
  const z = -100 + sz * 320;
  const hue = 220 + sh * 40;
  const w = 280 + (i % 3) * 60;
  const h = 158 + (i % 3) * 28;
  return (
    <div
      style={{
        position: "absolute",
        left: `${sx * 78 + 6}%`,
        top: `${28 + (i % 4) * 9}%`,
        width: w,
        height: h,
        transform: `translate3d(0, ${fallY + restY}px, ${z}px) rotateX(${tiltX}deg) rotateY(${tiltY}deg)`,
        transformStyle: "preserve-3d",
        opacity: t * (0.7 + sh * 0.3),
        background: `linear-gradient(135deg, hsl(${hue} 60% 28%) 0%, hsl(${(hue + 40) % 360} 50% 14%) 100%)`,
        border: "1px solid rgba(255,255,255,0.08)",
        borderRadius: 6,
        boxShadow: `0 30px 60px -20px rgba(0,0,0,0.8), 0 0 30px rgba(139,92,246,0.08)`,
      }}
    >
      <div
        style={{
          position: "absolute",
          left: 8,
          bottom: 8,
          fontFamily: TYPE.mono.family,
          fontSize: 12,
          color: "rgba(255,255,255,0.45)",
          letterSpacing: "0.06em",
        }}
      >
        clip_{String(i + 1).padStart(3, "0")}
      </div>
      <div
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          bottom: 0,
          height: 3,
          background: `linear-gradient(90deg, transparent, hsl(${hue} 80% 60%), transparent)`,
          opacity: 0.5,
        }}
      />
    </div>
  );
};

const CrashFlash: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const trig = fps * 6.6;
  if (frame < trig) return null;
  const flash = interpolate(frame, [trig, trig + 4, trig + 10], [0, 1, 0.3], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const txt = interpolate(frame, [trig + 4, trig + 16], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  return (
    <>
      <div
        style={{
          position: "absolute",
          inset: 0,
          background:
            "radial-gradient(ellipse at center, rgba(248,113,113,0.45) 0%, transparent 60%)",
          opacity: flash,
          mixBlendMode: "screen",
        }}
      />
      <div
        style={{
          position: "absolute",
          top: "44%",
          left: 0,
          right: 0,
          textAlign: "center",
          fontFamily: TYPE.mono.family,
          fontSize: 36,
          color: "#fda4af",
          letterSpacing: "0.08em",
          textShadow:
            "0 0 12px rgba(248,113,113,0.8), 0 0 28px rgba(248,113,113,0.4)",
          opacity: txt,
        }}
      >
        Premiere has crashed.
      </div>
    </>
  );
};

const ChromaShake: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const start = fps * 4.5;
  const amount = interpolate(frame, [start, start + 30], [0, 8], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const dx = (random(`sx${frame}`) - 0.5) * amount;
  const dy = (random(`sy${frame}`) - 0.5) * amount;
  const rx = (random(`rx${frame}`) - 0.5) * amount * 0.6;
  return (
    <div
      style={{
        position: "absolute",
        inset: 0,
        transform: `translate3d(${dx}px, ${dy}px, 0)`,
      }}
    >
      <div
        style={{
          position: "absolute",
          inset: 0,
          transform: `translateX(${rx}px)`,
          mixBlendMode: "screen",
          filter: "hue-rotate(0deg) brightness(1)",
          opacity: amount > 1 ? 0.45 : 0,
        }}
      >
        {children}
      </div>
      <div
        style={{
          position: "absolute",
          inset: 0,
          transform: `translateX(${-rx}px)`,
          mixBlendMode: "screen",
          filter: "hue-rotate(180deg)",
          opacity: amount > 1 ? 0.4 : 0,
        }}
      >
        {children}
      </div>
      {children}
    </div>
  );
};

const Tag: React.FC<{ caption: string }> = ({ caption }) => {
  const frame = useCurrentFrame();
  const opacity = interpolate(frame, [0, 18], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.bezier(ENTRANCE[0], ENTRANCE[1], ENTRANCE[2], ENTRANCE[3]),
  });
  return (
    <div
      style={{
        position: "absolute",
        bottom: 60,
        left: 0,
        right: 0,
        textAlign: "center",
        fontFamily: TYPE.mono.family,
        fontSize: 26,
        color: "rgba(244,114,182,0.85)",
        letterSpacing: "0.16em",
        textShadow: "0 0 18px rgba(244,114,182,0.4)",
        opacity,
      }}
    >
      {caption}
    </div>
  );
};

export const PainScene: React.FC<PainSceneProps> = ({ caption }) => {
  const total = 28;
  return (
    <AbsoluteFill style={{ background: COLORS.bg, perspective: "1400px" }}>
      <Nebula variant="pain" />
      <SynthGrid hue="#a855f7" intensity={0.6} speed={1.2} />
      <Particles count={40} seed="pain" color="#f472b6" />
      <ChromaShake>
        <div
          style={{
            position: "absolute",
            inset: 0,
            transformStyle: "preserve-3d",
          }}
        >
          {Array.from({ length: total }).map((_, i) => (
            <FallingClip key={i} i={i} />
          ))}
        </div>
      </ChromaShake>
      <Tag caption={caption} />
      <CrashFlash />
      <ScanLines opacity={0.06} />
    </AbsoluteFill>
  );
};
