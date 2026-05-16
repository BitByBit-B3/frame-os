import React from "react";
import {
  AbsoluteFill,
  interpolate,
  useCurrentFrame,
  Easing,
} from "remotion";
import { APPLE_EASE_OUT, COLORS, TYPE, loadBrandFonts } from "@frameos/brand";
import { LUTBars, ThumbnailTile, type Message } from "@frameos/ui-mocks";
import {
  GlassCard,
  IntelligenceBackdrop,
  Reflection,
  SlowPush,
  VolumetricHaze,
} from "../primitives";

loadBrandFonts();

const BEATS: { userMsg: string }[] = [
  { userMsg: "Cut this to 60 seconds." },
  { userMsg: "Add b-roll on the mountain part." },
  { userMsg: "Make it cinematic." },
  { userMsg: "Pick a thumbnail." },
];

const BEAT_FRAMES = 82;

const ap = (n: number) =>
  Easing.bezier(
    APPLE_EASE_OUT[0],
    APPLE_EASE_OUT[1],
    APPLE_EASE_OUT[2],
    APPLE_EASE_OUT[3],
  )(n);

const SubjectPortrait: React.FC<{
  frame: number;
  type: "talking" | "broll";
}> = ({ frame, type }) => {
  if (type === "talking") {
    const breathe = 1 + Math.sin(frame / 22) * 0.006;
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
            width: 220,
            height: 280,
            borderRadius: "46% 46% 50% 50%",
            background:
              "radial-gradient(ellipse 70% 80% at 35% 35%, rgba(255,215,180,0.88) 0%, rgba(180,130,90,0.55) 45%, rgba(70,40,28,0.85) 80%, transparent 100%)",
            filter: "blur(1.2px)",
          }}
        />
        <div
          style={{
            position: "absolute",
            top: "18%",
            left: "62%",
            width: 8,
            height: 220,
            background:
              "linear-gradient(180deg, transparent, rgba(255,200,160,0.5), transparent)",
            filter: "blur(6px)",
            borderRadius: 8,
          }}
        />
      </div>
    );
  }
  const driftX = Math.sin(frame / 100) * 28;
  const driftY = Math.cos(frame / 140) * 14;
  return (
    <div
      style={{
        position: "absolute",
        inset: 0,
        overflow: "hidden",
        background:
          "linear-gradient(180deg, #0d1a26 0%, #08131c 40%, #070f17 100%)",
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
          top: "18%",
          right: "22%",
          width: 260,
          height: 260,
          borderRadius: "50%",
          background:
            "radial-gradient(circle, rgba(255,220,170,0.35) 0%, rgba(255,180,120,0.14) 40%, transparent 70%)",
          filter: "blur(10px)",
        }}
      />
      <div
        style={{
          position: "absolute",
          top: "32%",
          left: "10%",
          right: "10%",
          height: 1,
          background:
            "linear-gradient(90deg, transparent 0%, rgba(255,210,160,0.45) 50%, transparent 100%)",
          filter: "blur(1.5px)",
        }}
      />
    </div>
  );
};

const PreviewArea: React.FC<{ frame: number }> = ({ frame }) => {
  const beat = Math.floor(frame / BEAT_FRAMES);
  const local = frame % BEAT_FRAMES;
  const tLinear = local / BEAT_FRAMES;
  const t = ap(tLinear);
  const fadeIn = interpolate(local, [0, 24], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.bezier(
      APPLE_EASE_OUT[0],
      APPLE_EASE_OUT[1],
      APPLE_EASE_OUT[2],
      APPLE_EASE_OUT[3],
    ),
  });

  const previewFrame = (content: React.ReactNode, label: string) => (
    <div
      style={{
        position: "relative",
        width: "100%",
        height: "100%",
        borderRadius: 14,
        overflow: "hidden",
        border: "1px solid rgba(255,255,255,0.08)",
        opacity: fadeIn,
        boxShadow:
          "inset 0 0 0 1px rgba(255,255,255,0.03), 0 20px 60px -20px rgba(0,0,0,0.5)",
      }}
    >
      {content}
      <div
        style={{
          position: "absolute",
          bottom: 16,
          left: 16,
          padding: "6px 12px",
          borderRadius: 6,
          background: "rgba(8,8,12,0.55)",
          backdropFilter: "blur(20px) saturate(1.5)",
          color: "rgba(255,255,255,0.92)",
          fontFamily: TYPE.mono.family,
          fontSize: 11,
          letterSpacing: "0.18em",
          textTransform: "uppercase",
          border: "1px solid rgba(255,255,255,0.08)",
        }}
      >
        {label}
      </div>
      <div
        style={{
          position: "absolute",
          inset: 0,
          boxShadow:
            "inset 0 0 100px rgba(0,0,0,0.5), inset 0 0 30px rgba(0,0,0,0.35)",
          pointerEvents: "none",
        }}
      />
    </div>
  );

  switch (beat) {
    case 0: {
      const cutPulse = Math.floor(t * 14);
      return previewFrame(
        <div
          style={{
            position: "absolute",
            inset: 0,
            background:
              "radial-gradient(ellipse 85% 65% at 50% 50%, #1c1d27 0%, #0a0a14 100%)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            gap: 8,
            padding: "0 40px",
          }}
        >
          {Array.from({ length: 22 }).map((_, i) => {
            const removed = i % 3 === 0 && i / 3 < cutPulse;
            const hue = (i * 19 + 260) % 360;
            return (
              <div
                key={i}
                style={{
                  width: 22,
                  height: removed ? 14 : 380,
                  borderRadius: 3,
                  background: removed
                    ? "rgba(255,255,255,0.05)"
                    : `linear-gradient(180deg, hsl(${hue} 50% 36%) 0%, hsl(${hue} 55% 18%) 100%)`,
                  opacity: removed ? 0.25 : 0.92,
                }}
              />
            );
          })}
        </div>,
        "auto-cutting",
      );
    }
    case 1: {
      const cross = t;
      return previewFrame(
        <>
          <div style={{ position: "absolute", inset: 0, opacity: 1 - cross }}>
            <SubjectPortrait frame={frame} type="talking" />
          </div>
          <div style={{ position: "absolute", inset: 0, opacity: cross }}>
            <SubjectPortrait frame={frame} type="broll" />
          </div>
        </>,
        cross < 0.5 ? "talking head" : "b-roll · drone",
      );
    }
    case 2:
      return previewFrame(
        <>
          <SubjectPortrait frame={frame} type="talking" />
          <div
            style={{
              position: "absolute",
              inset: 0,
              background: `linear-gradient(135deg, rgba(255,140,80,${0.2 + t * 0.18}) 0%, rgba(110,50,90,${0.12 + t * 0.1}) 100%)`,
              mixBlendMode: "overlay",
            }}
          />
          <div style={{ position: "absolute", top: 16, right: 16 }}>
            <LUTBars shift={t * 2 - 1} />
          </div>
        </>,
        "cinematic lut",
      );
    case 3: {
      const selectedIdx = t > 0.55 ? 3 : Math.floor(t * 10) % 6;
      return previewFrame(
        <div
          style={{
            position: "absolute",
            inset: 0,
            background:
              "radial-gradient(ellipse 70% 70% at 50% 50%, #131420 0%, #07080d 100%)",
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
                filter:
                  i === selectedIdx
                    ? "none"
                    : "saturate(0.55) brightness(0.65)",
                opacity: i === selectedIdx ? 1 : 0.7,
              }}
            >
              <ThumbnailTile
                hue={(i * 53 + 260) % 360}
                selected={i === selectedIdx}
              />
            </div>
          ))}
        </div>,
        "thumbnail",
      );
    }
    default:
      return previewFrame(
        <div style={{ position: "absolute", inset: 0, background: "#000" }} />,
        "",
      );
  }
};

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
        padding: "26px 22px",
        display: "flex",
        flexDirection: "column",
        gap: 12,
      }}
    >
      <div
        style={{
          fontFamily: TYPE.mono.family,
          fontSize: 11,
          color: "rgba(255,255,255,0.4)",
          letterSpacing: "0.28em",
          textTransform: "uppercase",
          marginBottom: 10,
        }}
      >
        Conversation
      </div>
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          gap: 10,
          overflow: "hidden",
        }}
      >
        {messages.map((m, idx) => {
          const msgStart = idx * BEAT_FRAMES;
          const fadeIn = interpolate(
            frame,
            [msgStart, msgStart + 20],
            [0, 1],
            {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
              easing: Easing.bezier(
                APPLE_EASE_OUT[0],
                APPLE_EASE_OUT[1],
                APPLE_EASE_OUT[2],
                APPLE_EASE_OUT[3],
              ),
            },
          );
          const lift = interpolate(frame, [msgStart, msgStart + 24], [12, 0], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          });
          return (
            <div
              key={m.id}
              style={{
                background:
                  "linear-gradient(135deg, rgba(167,123,250,0.95) 0%, rgba(139,92,246,0.95) 60%, rgba(124,75,232,0.95) 100%)",
                color: "#fff",
                padding: "12px 16px",
                borderRadius: 14,
                fontFamily: TYPE.display.family,
                fontSize: 15,
                lineHeight: 1.4,
                opacity: fadeIn,
                transform: `translateY(${lift}px)`,
                marginLeft: "auto",
                maxWidth: "92%",
                boxShadow: `
                  0 10px 26px -8px rgba(139,92,246,0.5),
                  0 4px 10px -4px rgba(139,92,246,0.4),
                  inset 0 1px 0 rgba(255,255,255,0.18)
                `,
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

const TimelineRow: React.FC<{ frame: number }> = ({ frame }) => {
  const beat = Math.floor(frame / BEAT_FRAMES);
  const clipCount = beat === 0 ? Math.min(14, Math.floor(frame / 5) + 1) : 14;
  return (
    <div
      style={{
        height: "100%",
        padding: "18px 22px",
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
          letterSpacing: "0.26em",
          textTransform: "uppercase",
        }}
      >
        Timeline · {String(Math.floor((frame / BEAT_FRAMES) * 12)).padStart(2, "0")}s
      </div>
      <div style={{ display: "flex", gap: 4, height: 56 }}>
        {Array.from({ length: clipCount }).map((_, i) => {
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
                position: "relative",
                overflow: "hidden",
                boxShadow: "inset 0 1px 0 rgba(255,255,255,0.08)",
              }}
            >
              <div
                style={{
                  position: "absolute",
                  inset: 0,
                  background:
                    "linear-gradient(180deg, transparent 50%, rgba(0,0,0,0.35) 100%)",
                }}
              />
            </div>
          );
        })}
      </div>
      <div
        style={{
          position: "absolute",
          left: `${((frame % BEAT_FRAMES) / BEAT_FRAMES) * 60 + 22}%`,
          top: 8,
          bottom: 8,
          width: 1.5,
          background: COLORS.accent,
          boxShadow: `0 0 10px ${COLORS.accent}`,
        }}
      />
    </div>
  );
};

const HeroShell: React.FC<{ frame: number }> = ({ frame }) => {
  const arrive = interpolate(frame, [0, 36], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.bezier(
      APPLE_EASE_OUT[0],
      APPLE_EASE_OUT[1],
      APPLE_EASE_OUT[2],
      APPLE_EASE_OUT[3],
    ),
  });
  const lift = interpolate(frame, [0, 36], [40, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.bezier(
      APPLE_EASE_OUT[0],
      APPLE_EASE_OUT[1],
      APPLE_EASE_OUT[2],
      APPLE_EASE_OUT[3],
    ),
  });

  const shellContent = (
    <GlassCard
      width={1320}
      height={720}
      blur={50}
      saturate={1.5}
      borderRadius={20}
      tint="rgba(14,14,22,0.6)"
      style={{
        display: "grid",
        gridTemplateColumns: "380px 1fr",
        gridTemplateRows: "46px 1fr 130px",
      }}
    >
      <div
        style={{
          gridRow: 1,
          gridColumn: "1 / 3",
          display: "flex",
          alignItems: "center",
          gap: 8,
          padding: "0 20px",
          borderBottom: "1px solid rgba(255,255,255,0.06)",
          background: "rgba(0,0,0,0.18)",
        }}
      >
        <span
          style={{
            width: 12,
            height: 12,
            borderRadius: "50%",
            background: "#ef4444",
            boxShadow: "inset 0 1px 0 rgba(255,255,255,0.2)",
          }}
        />
        <span
          style={{
            width: 12,
            height: 12,
            borderRadius: "50%",
            background: "#eab308",
            boxShadow: "inset 0 1px 0 rgba(255,255,255,0.2)",
          }}
        />
        <span
          style={{
            width: 12,
            height: 12,
            borderRadius: "50%",
            background: "#22c55e",
            boxShadow: "inset 0 1px 0 rgba(255,255,255,0.2)",
          }}
        />
        <div style={{ flex: 1 }} />
        <div
          style={{
            fontFamily: TYPE.mono.family,
            fontSize: 12,
            color: "rgba(255,255,255,0.5)",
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
          background: "rgba(0,0,0,0.12)",
        }}
      >
        <ChatColumn frame={frame} />
      </div>
      <div
        style={{
          gridRow: 2,
          gridColumn: 2,
          padding: 22,
          position: "relative",
        }}
      >
        <PreviewArea frame={frame} />
      </div>
      <div
        style={{
          gridRow: 3,
          gridColumn: "1 / 3",
          borderTop: "1px solid rgba(255,255,255,0.05)",
          background: "rgba(0,0,0,0.18)",
        }}
      >
        <TimelineRow frame={frame} />
      </div>
    </GlassCard>
  );

  return (
    <div
      style={{
        opacity: arrive,
        transform: `translateY(${lift}px)`,
      }}
    >
      <Reflection intensity={0.22} offsetY={12} blur={24}>
        {shellContent}
      </Reflection>
    </div>
  );
};

export const MagicMontage: React.FC = () => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill style={{ background: "#06070b" }}>
      <IntelligenceBackdrop intensity={0.85} />
      <VolumetricHaze angle={30} intensity={0.12} />
      <SlowPush from={1.0} to={1.04} durationSeconds={11}>
        <AbsoluteFill
          style={{
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <HeroShell frame={frame} />
        </AbsoluteFill>
      </SlowPush>
    </AbsoluteFill>
  );
};
