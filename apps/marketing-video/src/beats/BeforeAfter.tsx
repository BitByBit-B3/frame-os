import React from "react";
import {
  AbsoluteFill,
  random,
  Sequence,
  useCurrentFrame,
} from "remotion";
import { COLORS, TYPE } from "@frameos/brand";
import { GrainNoise, ImpactFlash } from "../primitives";

const CUT = 15;

const ChaosFlash: React.FC = () => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill style={{ background: "#08070d" }}>
      <div
        style={{
          position: "absolute",
          inset: 0,
          background:
            "radial-gradient(ellipse 70% 60% at 50% 50%, rgba(40,12,12,0.4) 0%, transparent 70%)",
        }}
      />
      <div
        style={{
          position: "absolute",
          left: 60,
          right: 60,
          top: "30%",
          display: "flex",
          flexDirection: "column",
          gap: 8,
        }}
      >
        {Array.from({ length: 4 }).map((_, row) => (
          <div key={row} style={{ display: "flex", gap: 3, height: 40 }}>
            {Array.from({ length: 28 }).map((_, i) => {
              const hue = (i * 17 + row * 53) % 360;
              const seed = random(`bf${row}${i}`);
              return (
                <div
                  key={i}
                  style={{
                    width: 30 + seed * 18,
                    background: `linear-gradient(135deg, hsl(${hue} 40% 28%) 0%, hsl(${hue} 50% 16%) 100%)`,
                    borderRadius: 2,
                    border: "1px solid rgba(255,255,255,0.04)",
                    transform: `translateX(${Math.sin((frame + i + row * 2) / 2) * 6}px)`,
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
          top: "12%",
          left: "12%",
          fontFamily: TYPE.mono.family,
          fontSize: 22,
          color: "rgba(248,113,113,0.9)",
          letterSpacing: "0.18em",
          textTransform: "uppercase",
          textShadow: "0 0 14px rgba(248,113,113,0.5)",
        }}
      >
        before · 6h 14m · 47 clips
      </div>
    </AbsoluteFill>
  );
};

const CleanFlash: React.FC = () => {
  return (
    <AbsoluteFill style={{ background: "#06070b" }}>
      <div
        style={{
          position: "absolute",
          inset: 0,
          background:
            "radial-gradient(ellipse 80% 60% at 50% 50%, rgba(60,40,120,0.35) 0%, transparent 70%)",
        }}
      />
      <div
        style={{
          position: "absolute",
          inset: "16% 80px",
          borderRadius: 14,
          overflow: "hidden",
          border: "1px solid rgba(255,255,255,0.1)",
          background:
            "linear-gradient(135deg, rgba(28,20,46,0.95) 0%, rgba(14,10,28,0.95) 100%)",
          boxShadow:
            "0 60px 120px -20px rgba(0,0,0,0.7), inset 0 1px 0 rgba(255,255,255,0.08)",
          display: "grid",
          gridTemplateRows: "44px 1fr 80px",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 8,
            padding: "0 18px",
            background: "rgba(0,0,0,0.2)",
            borderBottom: "1px solid rgba(255,255,255,0.05)",
          }}
        >
          <span
            style={{
              width: 12,
              height: 12,
              borderRadius: "50%",
              background: "#ef4444",
            }}
          />
          <span
            style={{
              width: 12,
              height: 12,
              borderRadius: "50%",
              background: "#eab308",
            }}
          />
          <span
            style={{
              width: 12,
              height: 12,
              borderRadius: "50%",
              background: "#22c55e",
            }}
          />
          <div style={{ flex: 1 }} />
          <div
            style={{
              fontFamily: TYPE.mono.family,
              fontSize: 12,
              color: "rgba(255,255,255,0.45)",
              letterSpacing: "0.24em",
              textTransform: "uppercase",
            }}
          >
            FrameOS · vlog_final
          </div>
          <div style={{ flex: 1 }} />
        </div>
        <div
          style={{
            position: "relative",
            background:
              "linear-gradient(135deg, #2a1a14 0%, #120907 60%, #060304 100%)",
          }}
        >
          <div
            style={{
              position: "absolute",
              bottom: 0,
              left: "25%",
              right: "25%",
              height: "55%",
              background:
                "radial-gradient(ellipse 70% 100% at 50% 100%, rgba(0,0,0,0.95) 0%, rgba(0,0,0,0.6) 50%, transparent 100%)",
              borderRadius: "60% 60% 0 0",
            }}
          />
          <div
            style={{
              position: "absolute",
              top: "20%",
              left: "50%",
              transform: "translateX(-50%)",
              width: 300,
              height: 380,
              borderRadius: "46% 46% 50% 50%",
              background:
                "radial-gradient(ellipse 70% 80% at 35% 35%, rgba(255,215,180,0.88) 0%, rgba(180,130,90,0.55) 45%, rgba(70,40,28,0.85) 80%, transparent 100%)",
              filter: "blur(1.4px)",
            }}
          />
        </div>
        <div
          style={{
            padding: "14px 18px",
            background: "rgba(0,0,0,0.2)",
            borderTop: "1px solid rgba(255,255,255,0.05)",
            display: "flex",
            gap: 4,
            alignItems: "center",
            height: "100%",
          }}
        >
          {Array.from({ length: 8 }).map((_, i) => {
            const hue = (i * 41 + 240) % 360;
            return (
              <div
                key={i}
                style={{
                  flex: 1,
                  height: "70%",
                  borderRadius: 3,
                  background: `linear-gradient(135deg, hsl(${hue} 50% 32%) 0%, hsl(${hue} 60% 18%) 100%)`,
                  border: "1px solid rgba(255,255,255,0.05)",
                }}
              />
            );
          })}
        </div>
      </div>
      <div
        style={{
          position: "absolute",
          top: "12%",
          left: "12%",
          fontFamily: TYPE.mono.family,
          fontSize: 22,
          color: COLORS.accent,
          letterSpacing: "0.18em",
          textTransform: "uppercase",
          textShadow: `0 0 14px ${COLORS.accentGlow}`,
        }}
      >
        after · 12s · ready to ship
      </div>
    </AbsoluteFill>
  );
};

export const BeforeAfter: React.FC = () => {
  return (
    <AbsoluteFill>
      <Sequence from={0} durationInFrames={CUT} layout="none">
        <ChaosFlash />
      </Sequence>
      <Sequence from={CUT} durationInFrames={CUT} layout="none">
        <CleanFlash />
      </Sequence>
      <Sequence from={CUT * 2} durationInFrames={CUT} layout="none">
        <ChaosFlash />
      </Sequence>
      <Sequence from={CUT * 3} durationInFrames={CUT} layout="none">
        <CleanFlash />
      </Sequence>
      <Sequence from={CUT * 4} durationInFrames={CUT} layout="none">
        <ChaosFlash />
      </Sequence>
      <Sequence from={CUT * 5} durationInFrames={CUT} layout="none">
        <CleanFlash />
      </Sequence>
      <ImpactFlash startFrame={0} durationFrames={4} peakAlpha={0.6} />
      <ImpactFlash startFrame={CUT * 2} durationFrames={4} peakAlpha={0.6} />
      <ImpactFlash startFrame={CUT * 4} durationFrames={4} peakAlpha={0.6} />
      <GrainNoise opacity={0.05} />
    </AbsoluteFill>
  );
};
