import React from "react";
import {
  AbsoluteFill,
  interpolate,
  useCurrentFrame,
  Easing,
} from "remotion";
import { COLORS, TYPE, loadBrandFonts } from "@frameos/brand";
import {
  FrameOSCaptions,
  LUTBars,
  ThumbnailTile,
  Waveform,
  type CaptionBlock,
  type Message,
} from "@frameos/ui-mocks";
import { FloorShadow, KeyLight, SlowPush, Vignette } from "../primitives";

loadBrandFonts();

const BEATS: { userMsg: string }[] = [
  { userMsg: "Cut this to 60 seconds, vlog vibe" },
  { userMsg: "Add b-roll where I'm talking about the mountain" },
  { userMsg: "Make it cinematic" },
  { userMsg: "Add music — pensive but hopeful" },
  { userMsg: "Smooth transitions between scenes" },
  { userMsg: "Captions, and find where I mention the launch" },
  { userMsg: "Stabilize the shaky shot and pick a thumbnail" },
];

const BEAT_FRAMES = 60;

// ─── Subject portrait (talking head / b-roll) ─────────────────────
const SubjectPortrait: React.FC<{
  frame: number;
  type: "talking" | "broll";
}> = ({ frame, type }) => {
  if (type === "talking") {
    const breathe = 1 + Math.sin(frame / 18) * 0.008;
    return (
      <div
        style={{
          position: "absolute",
          inset: 0,
          background:
            "radial-gradient(ellipse 65% 100% at 50% 65%, #2a1a14 0%, #120907 60%, #060304 100%)",
          transform: `scale(${breathe})`,
        }}
      >
        {/* shoulder silhouette */}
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
        {/* head — lit from upper-left */}
        <div
          style={{
            position: "absolute",
            top: "20%",
            left: "50%",
            transform: "translateX(-50%)",
            width: 220,
            height: 280,
            borderRadius: "46% 46% 50% 50%",
            background:
              "radial-gradient(ellipse 70% 80% at 35% 35%, rgba(255,215,180,0.85) 0%, rgba(180,130,90,0.55) 45%, rgba(70,40,28,0.85) 80%, transparent 100%)",
            filter: "blur(1.2px)",
          }}
        />
        {/* rim light */}
        <div
          style={{
            position: "absolute",
            top: "18%",
            left: "62%",
            width: 8,
            height: 220,
            background:
              "linear-gradient(180deg, transparent, rgba(255,200,160,0.45), transparent)",
            filter: "blur(6px)",
            borderRadius: 8,
          }}
        />
      </div>
    );
  }
  // b-roll: drone-over-mountain feel
  const driftX = Math.sin(frame / 80) * 30;
  const driftY = Math.cos(frame / 120) * 14;
  return (
    <div
      style={{
        position: "absolute",
        inset: 0,
        overflow: "hidden",
        background:
          "linear-gradient(180deg, #0a1620 0%, #07131d 40%, #060f17 100%)",
      }}
    >
      <div
        style={{
          position: "absolute",
          left: -50 + driftX,
          right: -50 - driftX,
          bottom: 0 + driftY,
          height: "60%",
        }}
      >
        {/* Far mountain */}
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
        {/* Near mountain */}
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
      {/* atmospheric sun glare */}
      <div
        style={{
          position: "absolute",
          top: "20%",
          right: "22%",
          width: 220,
          height: 220,
          borderRadius: "50%",
          background:
            "radial-gradient(circle, rgba(255,210,160,0.32) 0%, rgba(255,180,120,0.12) 40%, transparent 70%)",
          filter: "blur(8px)",
        }}
      />
      {/* lens flare streak */}
      <div
        style={{
          position: "absolute",
          top: "32%",
          left: "10%",
          right: "10%",
          height: 1,
          background:
            "linear-gradient(90deg, transparent 0%, rgba(255,210,160,0.4) 50%, transparent 100%)",
          filter: "blur(1.5px)",
        }}
      />
    </div>
  );
};

// ─── The hero shell (no tilt, Apple-style centered floating panel) ──
const HeroShell: React.FC<{ frame: number }> = ({ frame }) => {
  const arrive = interpolate(frame, [0, 24], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.bezier(0.22, 1, 0.36, 1),
  });
  const lift = interpolate(frame, [0, 24], [24, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.bezier(0.22, 1, 0.36, 1),
  });

  return (
    <div
      style={{
        width: "min(72vw, 1280px)",
        height: "min(56vw, 720px)",
        opacity: arrive,
        transform: `translateY(${lift}px)`,
        borderRadius: 18,
        background:
          "linear-gradient(180deg, rgba(22,22,28,0.96) 0%, rgba(14,14,20,0.96) 100%)",
        border: "1px solid rgba(255,255,255,0.07)",
        boxShadow: `
          0 60px 120px -20px rgba(0,0,0,0.85),
          0 24px 60px -10px rgba(0,0,0,0.6),
          0 0 0 1px rgba(255,255,255,0.03),
          inset 0 1px 0 rgba(255,255,255,0.06)
        `,
        overflow: "hidden",
        display: "grid",
        gridTemplateColumns: "360px 1fr",
        gridTemplateRows: "44px 1fr 124px",
      }}
    >
      {/* Title bar */}
      <div
        style={{
          gridRow: 1,
          gridColumn: "1 / 3",
          display: "flex",
          alignItems: "center",
          gap: 8,
          padding: "0 18px",
          borderBottom: "1px solid rgba(255,255,255,0.04)",
          background: "rgba(8,8,12,0.4)",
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
            color: "rgba(255,255,255,0.4)",
            letterSpacing: "0.18em",
            textTransform: "uppercase",
          }}
        >
          FrameOS · VLOG_LAUNCH
        </div>
        <div style={{ flex: 1 }} />
      </div>
      {/* chat slot */}
      <div
        style={{
          gridRow: 2,
          gridColumn: 1,
          borderRight: "1px solid rgba(255,255,255,0.05)",
        }}
      >
        <ChatColumn frame={frame} />
      </div>
      {/* preview slot */}
      <div
        style={{
          gridRow: 2,
          gridColumn: 2,
          padding: 18,
          position: "relative",
        }}
      >
        <PreviewArea frame={frame} />
      </div>
      {/* timeline slot */}
      <div
        style={{
          gridRow: 3,
          gridColumn: "1 / 3",
          borderTop: "1px solid rgba(255,255,255,0.05)",
        }}
      >
        <TimelineRow frame={frame} />
      </div>
    </div>
  );
};

// ─── Chat column (clean, Apple Messages-like) ─────────────────────
const ChatColumn: React.FC<{ frame: number }> = ({ frame }) => {
  const messages: Message[] = BEATS.slice(
    0,
    Math.min(BEATS.length, Math.floor(frame / BEAT_FRAMES) + 1),
  ).map((b, i) => ({
    id: `m${i}`,
    role: "user" as const,
    body: b.userMsg,
  }));
  return (
    <div
      style={{
        height: "100%",
        padding: "20px 18px",
        display: "flex",
        flexDirection: "column",
        gap: 10,
        background: "rgba(10,10,14,0.6)",
      }}
    >
      <div
        style={{
          fontFamily: TYPE.mono.family,
          fontSize: 11,
          color: "rgba(255,255,255,0.35)",
          letterSpacing: "0.22em",
          textTransform: "uppercase",
          marginBottom: 6,
        }}
      >
        Conversation
      </div>
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          gap: 8,
          overflow: "hidden",
        }}
      >
        {messages.map((m, idx) => {
          const msgStart = idx * BEAT_FRAMES;
          const fadeIn = interpolate(
            frame,
            [msgStart, msgStart + 14],
            [0, 1],
            { extrapolateLeft: "clamp", extrapolateRight: "clamp" },
          );
          const lift = interpolate(
            frame,
            [msgStart, msgStart + 18],
            [10, 0],
            { extrapolateLeft: "clamp", extrapolateRight: "clamp" },
          );
          return (
            <div
              key={m.id}
              style={{
                background:
                  "linear-gradient(135deg, rgba(139,92,246,0.92) 0%, rgba(124,75,232,0.92) 100%)",
                color: "#fff",
                padding: "10px 14px",
                borderRadius: 12,
                fontFamily: TYPE.display.family,
                fontSize: 13.5,
                lineHeight: 1.4,
                opacity: fadeIn,
                transform: `translateY(${lift}px)`,
                marginLeft: "auto",
                maxWidth: "92%",
                boxShadow: "0 8px 24px -8px rgba(139,92,246,0.45)",
              }}
            >
              {m.body}
            </div>
          );
        })}
      </div>
    </div>
  );
};

// ─── Preview content per beat ────────────────────────────────────
const PreviewArea: React.FC<{ frame: number }> = ({ frame }) => {
  const beat = Math.floor(frame / BEAT_FRAMES);
  const local = frame % BEAT_FRAMES;
  const t = local / BEAT_FRAMES;
  const fadeIn = interpolate(local, [0, 12], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  const frameWrap = (content: React.ReactNode, label: string) => (
    <div
      style={{
        position: "relative",
        width: "100%",
        height: "100%",
        borderRadius: 10,
        overflow: "hidden",
        border: "1px solid rgba(255,255,255,0.06)",
        opacity: fadeIn,
      }}
    >
      {content}
      <div
        style={{
          position: "absolute",
          bottom: 14,
          left: 14,
          padding: "5px 10px",
          borderRadius: 4,
          background: "rgba(0,0,0,0.55)",
          backdropFilter: "blur(12px)",
          color: "rgba(255,255,255,0.85)",
          fontFamily: TYPE.mono.family,
          fontSize: 11,
          letterSpacing: "0.16em",
          textTransform: "uppercase",
        }}
      >
        {label}
      </div>
      {/* subtle inner shadow / vignette inside preview */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          boxShadow:
            "inset 0 0 80px rgba(0,0,0,0.45), inset 0 0 20px rgba(0,0,0,0.3)",
          pointerEvents: "none",
        }}
      />
    </div>
  );

  switch (beat) {
    case 0: {
      // Auto-cut: a row of clips, some get removed
      const cutPulse = Math.floor(t * 12);
      return frameWrap(
        <div
          style={{
            position: "absolute",
            inset: 0,
            background:
              "radial-gradient(ellipse 80% 60% at 50% 50%, #1a1a22 0%, #08080d 100%)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            gap: 6,
            padding: "0 40px",
          }}
        >
          {Array.from({ length: 18 }).map((_, i) => {
            const removed = i % 3 === 0 && i / 3 < cutPulse;
            const hue = (i * 17 + 220) % 360;
            return (
              <div
                key={i}
                style={{
                  width: 24,
                  height: removed ? 12 : 320,
                  borderRadius: 3,
                  background: removed
                    ? "rgba(255,255,255,0.06)"
                    : `linear-gradient(180deg, hsl(${hue} 40% 32%) 0%, hsl(${hue} 45% 18%) 100%)`,
                  transition: "none",
                  opacity: removed ? 0.3 : 0.9,
                }}
              />
            );
          })}
        </div>,
        "Auto-cutting",
      );
    }
    case 1: {
      const cross = t;
      return frameWrap(
        <>
          <div style={{ position: "absolute", inset: 0, opacity: 1 - cross }}>
            <SubjectPortrait frame={frame} type="talking" />
          </div>
          <div style={{ position: "absolute", inset: 0, opacity: cross }}>
            <SubjectPortrait frame={frame} type="broll" />
          </div>
        </>,
        cross < 0.5 ? "Talking head" : "B-roll · drone",
      );
    }
    case 2:
      return frameWrap(
        <>
          <SubjectPortrait frame={frame} type="talking" />
          <div
            style={{
              position: "absolute",
              inset: 0,
              background: `linear-gradient(135deg, rgba(255,130,60,${0.18 + t * 0.18}) 0%, rgba(110,50,90,${0.08 + t * 0.08}) 100%)`,
              mixBlendMode: "overlay",
            }}
          />
          <div style={{ position: "absolute", top: 14, right: 14 }}>
            <LUTBars shift={t * 2 - 1} />
          </div>
        </>,
        "Cinematic LUT",
      );
    case 3:
      return frameWrap(
        <div
          style={{
            position: "absolute",
            inset: 0,
            background: "linear-gradient(180deg, #15151b 0%, #08080c 100%)",
            display: "flex",
            flexDirection: "column",
            justifyContent: "center",
            alignItems: "center",
            gap: 28,
          }}
        >
          <div
            style={{
              fontFamily: TYPE.mono.family,
              fontSize: 12,
              color: "rgba(255,255,255,0.45)",
              letterSpacing: "0.32em",
              textTransform: "uppercase",
            }}
          >
            pensive · hopeful · 92 BPM
          </div>
          <Waveform bars={64} progress={t} height={100} />
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 10,
              fontFamily: TYPE.mono.family,
              fontSize: 11,
              color: "rgba(255,255,255,0.55)",
              letterSpacing: "0.16em",
              textTransform: "uppercase",
            }}
          >
            <span
              style={{
                width: 8,
                height: 8,
                borderRadius: "50%",
                background: COLORS.accent,
                boxShadow: `0 0 12px ${COLORS.accent}`,
              }}
            />
            Generating · gemini
          </div>
        </div>,
        "Score",
      );
    case 4: {
      return frameWrap(
        <div
          style={{
            position: "absolute",
            inset: 0,
            background:
              "radial-gradient(ellipse at 50% 50%, #1a1115 0%, #07050a 100%)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            gap: 28,
          }}
        >
          <div
            style={{
              width: "30%",
              height: "76%",
              background:
                "radial-gradient(ellipse at 35% 35%, #4ade80 0%, #14532d 60%, #032213 100%)",
              filter: `blur(${t * 10}px)`,
              opacity: 1 - t * 0.5,
              borderRadius: 6,
            }}
          />
          <div
            style={{
              fontFamily: TYPE.mono.family,
              fontSize: 26,
              color: "rgba(255,255,255,0.6)",
              letterSpacing: "0.2em",
            }}
          >
            ⟶
          </div>
          <div
            style={{
              width: "30%",
              height: "76%",
              background:
                "radial-gradient(ellipse at 70% 70%, #a78bfa 0%, #312e81 50%, #0a0816 100%)",
              filter: `blur(${(1 - t) * 10}px)`,
              opacity: 0.55 + t * 0.45,
              borderRadius: 6,
            }}
          />
        </div>,
        "Transition · neural",
      );
    }
    case 5: {
      const captions: CaptionBlock[] = [
        {
          id: "cap1",
          startMs: 0,
          durationMs: 900,
          text: "welcome back to the channel",
        },
        {
          id: "cap2",
          startMs: 900,
          durationMs: 800,
          text: "big launch this week",
        },
        {
          id: "cap3",
          startMs: 1700,
          durationMs: 1000,
          text: "let's get into it",
          highlighted: t > 0.5,
        },
      ];
      return frameWrap(
        <>
          <div style={{ position: "absolute", inset: 0, opacity: 0.55 }}>
            <SubjectPortrait frame={frame} type="talking" />
          </div>
          <div
            style={{
              position: "absolute",
              left: 24,
              right: 24,
              bottom: 64,
            }}
          >
            <FrameOSCaptions captions={captions} viewportMs={2700} />
          </div>
          <div
            style={{
              position: "absolute",
              top: 14,
              left: 14,
              padding: "5px 10px",
              borderRadius: 4,
              background: "rgba(139,92,246,0.15)",
              border: `1px solid ${COLORS.accent}`,
              color: COLORS.accent,
              fontFamily: TYPE.mono.family,
              fontSize: 10,
              letterSpacing: "0.18em",
            }}
          >
            FOUND · "launch"
          </div>
        </>,
        "Captions · search",
      );
    }
    case 6: {
      const selectedIdx = t > 0.55 ? 3 : Math.floor(t * 10) % 6;
      return frameWrap(
        <div
          style={{
            position: "absolute",
            inset: 0,
            background:
              "radial-gradient(ellipse 70% 70% at 50% 50%, #11141a 0%, #06080b 100%)",
            display: "grid",
            gridTemplateColumns: "repeat(3, 1fr)",
            gridTemplateRows: "repeat(2, 1fr)",
            gap: 18,
            padding: 36,
            placeItems: "center",
          }}
        >
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <div
              key={i}
              style={{
                transform: `scale(${i === selectedIdx ? 1.06 : 0.9})`,
                filter: i === selectedIdx ? "none" : "saturate(0.55) brightness(0.7)",
                opacity: i === selectedIdx ? 1 : 0.7,
              }}
            >
              <ThumbnailTile
                hue={(i * 53 + 220) % 360}
                selected={i === selectedIdx}
              />
            </div>
          ))}
        </div>,
        "Thumbnail",
      );
    }
    default:
      return frameWrap(
        <div
          style={{
            position: "absolute",
            inset: 0,
            background: "#000",
          }}
        />,
        "—",
      );
  }
};

// ─── Timeline row ────────────────────────────────────────────────
const TimelineRow: React.FC<{ frame: number }> = ({ frame }) => {
  const beat = Math.floor(frame / BEAT_FRAMES);
  const clipCount = beat === 0 ? Math.min(14, Math.floor(frame / 4) + 1) : 14;
  return (
    <div
      style={{
        height: "100%",
        padding: "16px 20px",
        background: "rgba(8,8,12,0.6)",
        position: "relative",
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
          letterSpacing: "0.2em",
          textTransform: "uppercase",
        }}
      >
        Timeline · {String(Math.floor((frame / BEAT_FRAMES) * 8)).padStart(2, "0")}s
      </div>
      <div style={{ display: "flex", gap: 4, height: 52 }}>
        {Array.from({ length: clipCount }).map((_, i) => {
          const hue = (i * 37 + 220) % 360;
          const width = 30 + ((i * 13) % 40);
          return (
            <div
              key={i}
              style={{
                width: `${width}px`,
                height: "100%",
                borderRadius: 3,
                background: `linear-gradient(135deg, hsl(${hue} 40% 32%) 0%, hsl(${hue} 50% 18%) 100%)`,
                border: "1px solid rgba(255,255,255,0.05)",
                position: "relative",
                overflow: "hidden",
              }}
            >
              <div
                style={{
                  position: "absolute",
                  inset: 0,
                  background:
                    "linear-gradient(180deg, transparent 50%, rgba(0,0,0,0.3) 100%)",
                }}
              />
            </div>
          );
        })}
      </div>
      <div
        style={{
          position: "absolute",
          left: `${((frame % BEAT_FRAMES) / BEAT_FRAMES) * 60 + 20}%`,
          top: 6,
          bottom: 6,
          width: 1.5,
          background: COLORS.accent,
          boxShadow: `0 0 8px ${COLORS.accent}`,
        }}
      />
    </div>
  );
};

// ─── Top-level scene ────────────────────────────────────────────
export const MagicMontage: React.FC = () => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      <KeyLight x={0.18} y={-0.1} intensity={0.16} />
      <KeyLight
        x={0.85}
        y={1.1}
        intensity={0.1}
        color="139,92,246"
        size={1.2}
      />
      <SlowPush from={1.0} to={1.05} durationSeconds={14}>
        <AbsoluteFill
          style={{
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <FloorShadow y="86%" width="56%" intensity={0.9} blur={70} />
          <HeroShell frame={frame} />
        </AbsoluteFill>
      </SlowPush>
      <Vignette intensity={0.8} />
    </AbsoluteFill>
  );
};
