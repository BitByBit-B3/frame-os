import React from "react";
import { AbsoluteFill, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { TYPE } from "@frameos/brand";
import {
  GrainNoise,
  IntelligenceBackdrop,
  PerspectiveCard,
  StaggerFade,
} from "../primitives";

const FrameOSChrome: React.FC<{ frame: number }> = ({ frame }) => {
  const { fps } = useVideoConfig();
  const chatStart = 18;
  return (
    <div
      style={{
        width: 1320,
        height: 720,
        borderRadius: 18,
        background:
          "linear-gradient(180deg, rgba(20,18,30,0.96) 0%, rgba(12,10,20,0.96) 100%)",
        border: "1px solid rgba(255,255,255,0.10)",
        boxShadow: `
          0 60px 120px -20px rgba(0,0,0,0.85),
          0 24px 60px -10px rgba(0,0,0,0.6),
          0 0 0 1px rgba(255,255,255,0.03),
          inset 0 1px 0 rgba(255,255,255,0.06)
        `,
        overflow: "hidden",
        display: "grid",
        gridTemplateColumns: "380px 1fr",
        gridTemplateRows: "46px 1fr 124px",
      }}
    >
      <div
        style={{
          gridRow: 1,
          gridColumn: "1 / 3",
          display: "flex",
          alignItems: "center",
          gap: 8,
          padding: "0 18px",
          borderBottom: "1px solid rgba(255,255,255,0.05)",
          background: "rgba(0,0,0,0.25)",
        }}
      >
        {["#ef4444", "#eab308", "#22c55e"].map((c, i) => (
          <span
            key={i}
            style={{
              width: 12,
              height: 12,
              borderRadius: "50%",
              background: c,
              boxShadow: "inset 0 1px 0 rgba(255,255,255,0.2)",
            }}
          />
        ))}
        <div style={{ flex: 1 }} />
        <div
          style={{
            fontFamily: TYPE.mono.family,
            fontSize: 12,
            color: "rgba(255,255,255,0.45)",
            letterSpacing: "0.22em",
            textTransform: "uppercase",
          }}
        >
          FrameOS · vlog_launch
        </div>
        <div style={{ flex: 1 }} />
      </div>
      <div
        style={{
          gridRow: 2,
          gridColumn: 1,
          borderRight: "1px solid rgba(255,255,255,0.05)",
          background: "rgba(0,0,0,0.18)",
          padding: "22px 20px",
        }}
      >
        <div
          style={{
            fontFamily: TYPE.mono.family,
            fontSize: 11,
            color: "rgba(255,255,255,0.4)",
            letterSpacing: "0.26em",
            textTransform: "uppercase",
            marginBottom: 18,
          }}
        >
          Conversation
        </div>
        <StaggerFade startFrame={chatStart} staggerFrames={8} fromY={10}>
          {[
            "Cut this to 60 seconds.",
            "Add b-roll on the mountain part.",
            "Make it cinematic.",
          ].map((msg, i) => (
            <div
              key={i}
              style={{
                background:
                  "linear-gradient(135deg, rgba(167,139,250,0.95) 0%, rgba(139,92,246,0.95) 100%)",
                color: "#fff",
                padding: "11px 15px",
                borderRadius: 14,
                fontFamily: TYPE.display.family,
                fontSize: 14,
                lineHeight: 1.4,
                marginLeft: "auto",
                marginBottom: 8,
                maxWidth: "92%",
                boxShadow:
                  "0 8px 22px -8px rgba(139,92,246,0.45), inset 0 1px 0 rgba(255,255,255,0.15)",
              }}
            >
              {msg}
            </div>
          ))}
        </StaggerFade>
      </div>
      <div
        style={{
          gridRow: 2,
          gridColumn: 2,
          padding: 20,
          position: "relative",
        }}
      >
        <div
          style={{
            width: "100%",
            height: "100%",
            borderRadius: 12,
            background:
              "radial-gradient(ellipse 65% 100% at 50% 65%, #2a1a14 0%, #120907 60%, #060304 100%)",
            position: "relative",
            overflow: "hidden",
            border: "1px solid rgba(255,255,255,0.06)",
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
              top: "20%",
              left: "50%",
              transform: "translateX(-50%)",
              width: 240,
              height: 300,
              borderRadius: "46% 46% 50% 50%",
              background:
                "radial-gradient(ellipse 70% 80% at 35% 35%, rgba(255,215,180,0.88) 0%, rgba(180,130,90,0.55) 45%, rgba(70,40,28,0.85) 80%, transparent 100%)",
              filter: "blur(1.2px)",
            }}
          />
          <div
            style={{
              position: "absolute",
              bottom: 18,
              left: 18,
              padding: "5px 12px",
              borderRadius: 4,
              background: "rgba(0,0,0,0.55)",
              backdropFilter: "blur(14px)",
              color: "rgba(255,255,255,0.92)",
              fontFamily: TYPE.mono.family,
              fontSize: 11,
              letterSpacing: "0.22em",
              textTransform: "uppercase",
              border: "1px solid rgba(255,255,255,0.08)",
            }}
          >
            interview · take 3
          </div>
        </div>
      </div>
      <div
        style={{
          gridRow: 3,
          gridColumn: "1 / 3",
          borderTop: "1px solid rgba(255,255,255,0.05)",
          background: "rgba(0,0,0,0.2)",
          padding: "18px 22px",
          display: "flex",
          flexDirection: "column",
          gap: 8,
        }}
      >
        <div
          style={{
            fontFamily: TYPE.mono.family,
            fontSize: 10,
            color: "rgba(255,255,255,0.32)",
            letterSpacing: "0.26em",
            textTransform: "uppercase",
          }}
        >
          Timeline · 06:14
        </div>
        <div style={{ display: "flex", gap: 4, height: 56 }}>
          {Array.from({ length: 14 }).map((_, i) => {
            const local = Math.max(0, frame - chatStart - i * 2);
            const spr = spring({
              frame: local,
              fps,
              config: { damping: 18, stiffness: 140, mass: 0.5 },
            });
            const hue = (i * 37 + 260) % 360;
            const width = 30 + ((i * 13) % 40);
            return (
              <div
                key={i}
                style={{
                  width: `${width}px`,
                  height: "100%",
                  borderRadius: 3,
                  background: `linear-gradient(135deg, hsl(${hue} 45% 34%) 0%, hsl(${hue} 55% 18%) 100%)`,
                  border: "1px solid rgba(255,255,255,0.06)",
                  boxShadow: "inset 0 1px 0 rgba(255,255,255,0.08)",
                  opacity: spr,
                  transform: `translateY(${(1 - spr) * 8}px)`,
                }}
              />
            );
          })}
        </div>
      </div>
    </div>
  );
};

export const HomeScreen: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const labelSpr = spring({
    frame: Math.max(0, frame - 70),
    fps,
    config: { damping: 18, stiffness: 130, mass: 0.6 },
  });
  return (
    <AbsoluteFill style={{ background: "#06070b" }}>
      <IntelligenceBackdrop intensity={0.5} />
      <AbsoluteFill
        style={{
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <PerspectiveCard
          startFrame={0}
          rotateY={-6}
          rotateX={3}
          perspective={2200}
          driftAmount={0.5}
        >
          <FrameOSChrome frame={frame} />
        </PerspectiveCard>
      </AbsoluteFill>
      <div
        style={{
          position: "absolute",
          bottom: 80,
          left: 0,
          right: 0,
          textAlign: "center",
          opacity: labelSpr,
          transform: `translateY(${(1 - labelSpr) * 12}px)`,
          fontFamily: TYPE.mono.family,
          fontSize: 14,
          color: "rgba(255,255,255,0.5)",
          letterSpacing: "0.32em",
          textTransform: "uppercase",
        }}
      >
        the editor that listens
      </div>
      <GrainNoise opacity={0.04} />
    </AbsoluteFill>
  );
};
