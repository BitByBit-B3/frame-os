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
  IntelligenceBackdrop,
  PerspectiveCard,
} from "../primitives";

const BEAT = 100;

const SUBSHOTS: { label: string; sub: string }[] = [
  { label: "auto-cut", sub: "47 → 8 clips" },
  { label: "b-roll", sub: "veo 3 · mountain drone" },
  { label: "cinematic", sub: "lut applied" },
];

const TimelineCutSubshot: React.FC<{ localFrame: number }> = ({
  localFrame,
}) => {
  const { fps } = useVideoConfig();
  const initialCount = 18;
  const finalCount = 8;
  const cutProgress = spring({
    frame: Math.max(0, localFrame - 12),
    fps,
    config: { damping: 20, stiffness: 110, mass: 0.6 },
  });
  const visibleCount = Math.round(
    initialCount - (initialCount - finalCount) * cutProgress,
  );
  return (
    <div
      style={{
        position: "relative",
        width: "100%",
        height: "100%",
        borderRadius: 12,
        overflow: "hidden",
        background:
          "radial-gradient(ellipse 80% 60% at 50% 50%, #1a1426 0%, #07050d 100%)",
        border: "1px solid rgba(255,255,255,0.06)",
        display: "flex",
        flexDirection: "column",
        padding: 40,
        gap: 22,
      }}
    >
      <div
        style={{
          fontFamily: TYPE.mono.family,
          fontSize: 13,
          color: "rgba(255,255,255,0.45)",
          letterSpacing: "0.26em",
          textTransform: "uppercase",
        }}
      >
        timeline · 60s
      </div>
      <div style={{ display: "flex", gap: 6, flex: 1, alignItems: "stretch" }}>
        {Array.from({ length: initialCount }).map((_, i) => {
          const removed = i >= visibleCount;
          const itemSpr = spring({
            frame: Math.max(0, localFrame - 12 - i * 1.5),
            fps,
            config: { damping: 22, stiffness: 130, mass: 0.5 },
          });
          const hue = (i * 19 + 260) % 360;
          return (
            <div
              key={i}
              style={{
                flex: 1,
                background: removed
                  ? "rgba(255,255,255,0.04)"
                  : `linear-gradient(180deg, hsl(${hue} 50% 36%) 0%, hsl(${hue} 60% 18%) 100%)`,
                border: "1px solid rgba(255,255,255,0.06)",
                borderRadius: 4,
                opacity: removed ? 0.2 : 0.85 * (0.5 + 0.5 * itemSpr),
                transform: removed
                  ? `scaleY(${0.3 + 0.7 * (1 - cutProgress)})`
                  : `scaleY(${0.85 + 0.15 * itemSpr})`,
                boxShadow: removed
                  ? "none"
                  : "inset 0 1px 0 rgba(255,255,255,0.1), 0 4px 12px rgba(0,0,0,0.4)",
                willChange: "transform, opacity",
              }}
            />
          );
        })}
      </div>
    </div>
  );
};

const BrollSubshot: React.FC<{ localFrame: number }> = ({ localFrame }) => {
  const { fps } = useVideoConfig();
  const crossfadeSpr = spring({
    frame: Math.max(0, localFrame - 18),
    fps,
    config: { damping: 22, stiffness: 100, mass: 0.7 },
  });
  return (
    <div
      style={{
        position: "relative",
        width: "100%",
        height: "100%",
        borderRadius: 12,
        overflow: "hidden",
        border: "1px solid rgba(255,255,255,0.06)",
      }}
    >
      <div
        style={{
          position: "absolute",
          inset: 0,
          opacity: 1 - crossfadeSpr,
          background:
            "radial-gradient(ellipse 65% 100% at 50% 65%, #2a1a14 0%, #120907 60%, #060304 100%)",
        }}
      >
        <div
          style={{
            position: "absolute",
            bottom: 0,
            left: "20%",
            right: "20%",
            height: "55%",
            background:
              "radial-gradient(ellipse 70% 100% at 50% 100%, rgba(0,0,0,0.95) 0%, rgba(0,0,0,0.6) 50%, transparent 100%)",
            borderRadius: "60% 60% 0 0",
          }}
        />
        <div
          style={{
            position: "absolute",
            top: "16%",
            left: "50%",
            transform: "translateX(-50%)",
            width: 320,
            height: 400,
            borderRadius: "46% 46% 50% 50%",
            background:
              "radial-gradient(ellipse 70% 80% at 35% 35%, rgba(255,215,180,0.88) 0%, rgba(180,130,90,0.55) 45%, rgba(70,40,28,0.85) 80%, transparent 100%)",
            filter: "blur(1.4px)",
          }}
        />
      </div>
      <div
        style={{
          position: "absolute",
          inset: 0,
          opacity: crossfadeSpr,
          background:
            "linear-gradient(180deg, #0d1a26 0%, #08131c 40%, #070f17 100%)",
        }}
      >
        <div
          style={{
            position: "absolute",
            left: -60,
            right: -60,
            bottom: 0,
            height: "60%",
          }}
        >
          <div
            style={{
              position: "absolute",
              left: 0,
              right: 0,
              bottom: 0,
              height: "75%",
              background:
                "linear-gradient(180deg, transparent 0%, #1a2a36 30%, #0c1822 100%)",
              clipPath:
                "polygon(0 80%, 8% 50%, 18% 70%, 28% 35%, 40% 55%, 52% 25%, 64% 45%, 76% 20%, 88% 40%, 100% 30%, 100% 100%, 0 100%)",
              filter: "blur(0.8px)",
            }}
          />
          <div
            style={{
              position: "absolute",
              left: 0,
              right: 0,
              bottom: 0,
              height: "55%",
              background:
                "linear-gradient(180deg, transparent 0%, #0c1620 40%, #060d14 100%)",
              clipPath:
                "polygon(0 100%, 0 60%, 12% 35%, 22% 55%, 34% 20%, 48% 45%, 60% 28%, 72% 50%, 86% 25%, 100% 50%, 100% 100%)",
            }}
          />
        </div>
        <div
          style={{
            position: "absolute",
            top: "16%",
            right: "20%",
            width: 280,
            height: 280,
            borderRadius: "50%",
            background:
              "radial-gradient(circle, rgba(255,220,170,0.4) 0%, rgba(255,180,120,0.16) 40%, transparent 70%)",
            filter: "blur(10px)",
          }}
        />
      </div>
    </div>
  );
};

const CinematicSubshot: React.FC<{ localFrame: number }> = ({ localFrame }) => {
  const { fps } = useVideoConfig();
  const warmth = interpolate(localFrame, [0, 60], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.bezier(0.22, 1, 0.36, 1),
  });
  const barSpr = spring({
    frame: Math.max(0, localFrame - 14),
    fps,
    config: { damping: 22, stiffness: 110, mass: 0.6 },
  });
  return (
    <div
      style={{
        position: "relative",
        width: "100%",
        height: "100%",
        borderRadius: 12,
        overflow: "hidden",
        border: "1px solid rgba(255,255,255,0.06)",
      }}
    >
      <div
        style={{
          position: "absolute",
          inset: 0,
          background:
            "radial-gradient(ellipse 65% 100% at 50% 65%, #2a1a14 0%, #120907 60%, #060304 100%)",
        }}
      />
      <div
        style={{
          position: "absolute",
          bottom: 0,
          left: "20%",
          right: "20%",
          height: "55%",
          background:
            "radial-gradient(ellipse 70% 100% at 50% 100%, rgba(0,0,0,0.95) 0%, rgba(0,0,0,0.6) 50%, transparent 100%)",
          borderRadius: "60% 60% 0 0",
        }}
      />
      <div
        style={{
          position: "absolute",
          top: "16%",
          left: "50%",
          transform: "translateX(-50%)",
          width: 320,
          height: 400,
          borderRadius: "46% 46% 50% 50%",
          background:
            "radial-gradient(ellipse 70% 80% at 35% 35%, rgba(255,215,180,0.88) 0%, rgba(180,130,90,0.55) 45%, rgba(70,40,28,0.85) 80%, transparent 100%)",
          filter: "blur(1.4px)",
        }}
      />
      <div
        style={{
          position: "absolute",
          inset: 0,
          background: `linear-gradient(135deg, rgba(255,150,80,${0.15 + warmth * 0.35}) 0%, rgba(140,60,100,${0.1 + warmth * 0.22}) 100%)`,
          mixBlendMode: "overlay",
        }}
      />
      <div
        style={{
          position: "absolute",
          inset: 0,
          background: `linear-gradient(180deg, transparent 60%, rgba(40,18,30,${warmth * 0.3}) 100%)`,
          mixBlendMode: "multiply",
        }}
      />
      <div
        style={{
          position: "absolute",
          top: 24,
          right: 24,
          padding: 16,
          background: "rgba(20,16,32,0.88)",
          border: "1px solid rgba(255,255,255,0.08)",
          borderRadius: 10,
          backdropFilter: "blur(20px) saturate(1.4)",
          opacity: barSpr,
          transform: `translateX(${(1 - barSpr) * 30}px)`,
          display: "flex",
          flexDirection: "column",
          gap: 6,
        }}
      >
        {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => {
          const offset = warmth * 32 * (1 - Math.abs(0.5 - i / 7) * 2);
          return (
            <div
              key={i}
              style={{
                width: 160,
                height: 5,
                borderRadius: 2,
                background: `linear-gradient(90deg, ${COLORS.muted}, ${COLORS.accent})`,
                transform: `translateX(${offset}px)`,
              }}
            />
          );
        })}
      </div>
    </div>
  );
};

const SubshotView: React.FC<{ beat: number; localFrame: number }> = ({
  beat,
  localFrame,
}) => {
  switch (beat) {
    case 0:
      return <TimelineCutSubshot localFrame={localFrame} />;
    case 1:
      return <BrollSubshot localFrame={localFrame} />;
    case 2:
      return <CinematicSubshot localFrame={localFrame} />;
    default:
      return null;
  }
};

const SubshotLabel: React.FC<{
  label: string;
  sub: string;
  localFrame: number;
  fps: number;
}> = ({ label, sub, localFrame, fps }) => {
  const spr = spring({
    frame: Math.max(0, localFrame - 32),
    fps,
    config: { damping: 18, stiffness: 130, mass: 0.6 },
  });
  return (
    <div
      style={{
        opacity: spr,
        transform: `translateY(${(1 - spr) * 14}px)`,
        marginTop: 36,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        gap: 8,
      }}
    >
      <div
        style={{
          fontFamily: TYPE.display.family,
          fontSize: 40,
          fontWeight: 600,
          color: "rgba(255,255,255,0.96)",
          letterSpacing: "-0.025em",
        }}
      >
        {label}
      </div>
      <div
        style={{
          fontFamily: TYPE.mono.family,
          fontSize: 13,
          color: COLORS.muted,
          letterSpacing: "0.26em",
          textTransform: "uppercase",
        }}
      >
        {sub}
      </div>
    </div>
  );
};

export const DemoMontage: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const beat = Math.min(SUBSHOTS.length - 1, Math.floor(frame / BEAT));
  const localFrame = frame % BEAT;
  const sub = SUBSHOTS[beat]!;

  return (
    <AbsoluteFill style={{ background: "#06070b" }}>
      <IntelligenceBackdrop intensity={0.55} />
      <AbsoluteFill
        style={{
          alignItems: "center",
          justifyContent: "center",
          flexDirection: "column",
          padding: "70px 100px",
        }}
      >
        <div style={{ width: "100%", maxWidth: 1500, aspectRatio: "16 / 9" }}>
          <PerspectiveCard
            startFrame={0}
            rotateY={-4}
            rotateX={2}
            perspective={2400}
            driftAmount={0.3}
          >
            <SubshotView beat={beat} localFrame={localFrame} />
          </PerspectiveCard>
        </div>
        <SubshotLabel
          label={sub.label}
          sub={sub.sub}
          localFrame={localFrame}
          fps={fps}
        />
      </AbsoluteFill>
      <GrainNoise opacity={0.04} />
    </AbsoluteFill>
  );
};
