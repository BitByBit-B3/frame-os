import React from "react";
import {
  AbsoluteFill,
  interpolate,
  random,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import {
  COLORS,
  SPRING_ARRIVE,
  TYPE,
  loadBrandFonts,
} from "@frameos/brand";
import {
  FrameOSCaptions,
  FrameOSChat,
  FrameOSTimeline,
  LUTBars,
  ThumbnailTile,
  Waveform,
  type CaptionBlock,
  type Clip,
  type Message,
} from "@frameos/ui-mocks";
import {
  Nebula,
  Particles,
  ScanLines,
  SynthGrid,
} from "../primitives";

loadBrandFonts();

const BEATS: { label: string; userMsg: string }[] = [
  { label: "cut", userMsg: "Cut this to 60 seconds, vlog vibe" },
  { label: "broll", userMsg: "Add b-roll where I'm talking about the mountain" },
  { label: "color", userMsg: "Make it cinematic" },
  { label: "score", userMsg: "Add music — pensive but hopeful" },
  { label: "transitions", userMsg: "Smooth transitions between scenes" },
  { label: "captions", userMsg: "Captions, and find where I mention the launch" },
  { label: "stabilize", userMsg: "Stabilize the shaky shot and pick a thumbnail" },
];

const BEAT_FRAMES = 60;

const ChatPanel: React.FC = () => {
  const frame = useCurrentFrame();
  const messages: Message[] = BEATS.slice(
    0,
    Math.min(BEATS.length, Math.floor(frame / BEAT_FRAMES) + 1),
  ).map((b, i) => ({
    id: `m${i}`,
    role: "user" as const,
    body: b.userMsg,
  }));
  return <FrameOSChat messages={messages} />;
};

const TimelineForFrame: React.FC = () => {
  const frame = useCurrentFrame();
  const beat = Math.floor(frame / BEAT_FRAMES);
  const clipCount = beat === 0 ? Math.min(10, Math.floor(frame / 5) + 1) : 10;
  const clips: Clip[] = Array.from({ length: clipCount }).map((_, i) => ({
    id: `c${i}`,
    startMs: i * 6000,
    durationMs: 5500,
    thumbnailHue: (i * 41 + 220) % 360,
  }));
  return (
    <FrameOSTimeline
      clips={clips}
      playheadMs={(frame / BEAT_FRAMES) * 7000}
      viewportMs={60000}
    />
  );
};

const SubjectPortrait: React.FC<{ frame: number; type: "talking" | "broll" }> = ({
  frame,
  type,
}) => {
  if (type === "talking") {
    const breathe = 1 + Math.sin(frame / 14) * 0.012;
    return (
      <div
        style={{
          position: "absolute",
          inset: 0,
          background: `
            radial-gradient(ellipse 38% 56% at 50% 56%, rgba(254,226,200,0.55) 0%, rgba(254,180,140,0.18) 60%, transparent 80%),
            radial-gradient(ellipse 70% 50% at 50% 100%, rgba(120,60,40,0.6) 0%, transparent 60%),
            linear-gradient(135deg, #3a2b22 0%, #1c120c 100%)
          `,
          transform: `scale(${breathe})`,
        }}
      >
        <div
          style={{
            position: "absolute",
            top: "28%",
            left: "50%",
            transform: "translate(-50%, 0)",
            width: 240,
            height: 240,
            borderRadius: "50%",
            background:
              "radial-gradient(circle at 50% 40%, rgba(255,220,190,0.7) 0%, rgba(180,120,80,0.4) 70%, transparent 100%)",
            filter: "blur(2px)",
          }}
        />
      </div>
    );
  }
  const drift = (frame / 60) * 40;
  return (
    <div
      style={{
        position: "absolute",
        inset: 0,
        overflow: "hidden",
        background: `
          linear-gradient(180deg, #1d3a4a 0%, #0d1820 40%, #0a0f15 100%)
        `,
      }}
    >
      <div
        style={{
          position: "absolute",
          bottom: "8%",
          left: -drift,
          width: "140%",
          height: "60%",
          background: `
            linear-gradient(135deg, #2c4f5e 0%, transparent 50%),
            linear-gradient(225deg, #1e3848 0%, transparent 50%),
            #142632
          `,
          clipPath:
            "polygon(0 60%, 8% 30%, 14% 45%, 22% 18%, 30% 36%, 40% 12%, 48% 40%, 58% 22%, 66% 45%, 74% 18%, 84% 40%, 92% 28%, 100% 50%, 100% 100%, 0 100%)",
        }}
      />
      <div
        style={{
          position: "absolute",
          inset: 0,
          background:
            "radial-gradient(ellipse 60% 30% at 50% 30%, rgba(255,210,160,0.25) 0%, transparent 60%)",
          mixBlendMode: "screen",
        }}
      />
    </div>
  );
};

const PreviewForFrame: React.FC = () => {
  const frame = useCurrentFrame();
  const beat = Math.floor(frame / BEAT_FRAMES);
  const local = frame % BEAT_FRAMES;
  const t = local / BEAT_FRAMES;

  const previewBox = (content: React.ReactNode, label: string) => (
    <div
      style={{
        position: "relative",
        width: "100%",
        height: "100%",
        borderRadius: 14,
        overflow: "hidden",
        border: "1px solid rgba(255,255,255,0.10)",
        boxShadow:
          "0 30px 80px -20px rgba(0,0,0,0.7), 0 0 60px rgba(139,92,246,0.18)",
      }}
    >
      {content}
      <div
        style={{
          position: "absolute",
          bottom: 16,
          left: 16,
          padding: "8px 14px",
          borderRadius: 6,
          background: "rgba(0,0,0,0.55)",
          backdropFilter: "blur(12px)",
          border: "1px solid rgba(255,255,255,0.08)",
          color: COLORS.fg,
          fontFamily: TYPE.mono.family,
          fontSize: 13,
          letterSpacing: "0.06em",
          textTransform: "uppercase",
        }}
      >
        {label}
      </div>
      <div
        style={{
          position: "absolute",
          top: 16,
          right: 16,
          padding: "6px 10px",
          borderRadius: 4,
          background: "rgba(248,113,113,0.18)",
          border: "1px solid rgba(248,113,113,0.4)",
          color: "#fda4af",
          fontFamily: TYPE.mono.family,
          fontSize: 11,
          letterSpacing: "0.16em",
          display: "flex",
          alignItems: "center",
          gap: 6,
        }}
      >
        <span
          style={{
            width: 8,
            height: 8,
            borderRadius: "50%",
            background: "#fda4af",
            boxShadow: "0 0 10px #fda4af",
          }}
        />
        REC
      </div>
    </div>
  );

  switch (beat) {
    case 0: {
      const cutPulse = interpolate(t, [0, 1], [0, 6]);
      return previewBox(
        <div
          style={{
            position: "absolute",
            inset: 0,
            background:
              "linear-gradient(135deg, #221a16 0%, #0c0c10 100%)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            gap: 8,
          }}
        >
          {Array.from({ length: 12 }).map((_, i) => {
            const cut = i < cutPulse;
            return (
              <div
                key={i}
                style={{
                  width: 18,
                  height: 280,
                  background: cut
                    ? `linear-gradient(180deg, hsl(${(i * 23 + 220) % 360} 60% 40%), hsl(${(i * 23 + 220) % 360} 60% 22%))`
                    : "rgba(255,255,255,0.04)",
                  border: "1px solid rgba(255,255,255,0.06)",
                  borderRadius: 4,
                  boxShadow: cut
                    ? `0 0 24px ${COLORS.accentGlow}`
                    : "none",
                  transform: cut
                    ? `scaleY(${0.7 + Math.sin(frame / 4 + i) * 0.05})`
                    : "scaleY(0.4)",
                }}
              />
            );
          })}
        </div>,
        "Auto-cutting",
      );
    }
    case 1:
      return previewBox(
        <>
          <div
            style={{
              position: "absolute",
              inset: 0,
              opacity: t < 0.5 ? 1 : 1 - (t - 0.5) * 2,
            }}
          >
            <SubjectPortrait frame={frame} type="talking" />
          </div>
          <div
            style={{
              position: "absolute",
              inset: 0,
              opacity: t < 0.5 ? 0 : (t - 0.5) * 2,
            }}
          >
            <SubjectPortrait frame={frame} type="broll" />
          </div>
        </>,
        t < 0.5 ? "Talking head" : "B-roll: mountain drone",
      );
    case 2: {
      const warm = t;
      return previewBox(
        <div
          style={{
            position: "absolute",
            inset: 0,
            background: `linear-gradient(135deg, hsl(${20 - warm * 8} ${30 + warm * 50}% ${25 + warm * 6}%) 0%, hsl(${35 - warm * 18} ${40 + warm * 30}% ${10 + warm * 4}%) 100%)`,
          }}
        >
          <div
            style={{
              position: "absolute",
              inset: 0,
              opacity: 0.85,
            }}
          >
            <SubjectPortrait frame={frame} type="talking" />
          </div>
          <div
            style={{
              position: "absolute",
              inset: 0,
              background: `linear-gradient(135deg, rgba(255,160,80,${warm * 0.25}) 0%, transparent 60%)`,
              mixBlendMode: "overlay",
            }}
          />
          <div style={{ position: "absolute", top: 16, right: 80 }}>
            <LUTBars shift={t * 2 - 1} />
          </div>
        </div>,
        "Cinematic LUT",
      );
    }
    case 3:
      return previewBox(
        <div
          style={{
            position: "absolute",
            inset: 0,
            background:
              "linear-gradient(180deg, #15151c 0%, #0a0a0e 100%)",
            display: "flex",
            flexDirection: "column",
            justifyContent: "center",
            alignItems: "center",
            gap: 24,
          }}
        >
          <div
            style={{
              fontFamily: TYPE.mono.family,
              fontSize: 14,
              color: COLORS.muted,
              letterSpacing: "0.2em",
              textTransform: "uppercase",
            }}
          >
            pensive · hopeful · 92 bpm
          </div>
          <Waveform bars={64} progress={t} height={120} />
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 12,
              fontFamily: TYPE.mono.family,
              fontSize: 12,
              color: COLORS.fg,
              opacity: 0.8,
            }}
          >
            <span
              style={{
                width: 10,
                height: 10,
                borderRadius: "50%",
                background: COLORS.accent,
                boxShadow: `0 0 16px ${COLORS.accent}`,
              }}
            />
            generating · gemini
          </div>
        </div>,
        "Score gen",
      );
    case 4: {
      return previewBox(
        <div
          style={{
            position: "absolute",
            inset: 0,
            background:
              "linear-gradient(135deg, #1c1010 0%, #0a0608 100%)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            gap: 32,
          }}
        >
          <div
            style={{
              width: 320,
              height: 320,
              background:
                "radial-gradient(ellipse at 30% 30%, #4ade80 0%, #166534 40%, #052e16 100%)",
              filter: `blur(${t * 12}px)`,
              opacity: 1 - t * 0.4,
              borderRadius: 6,
              boxShadow: "0 0 40px rgba(74,222,128,0.25)",
            }}
          />
          <div
            style={{
              fontFamily: TYPE.mono.family,
              fontSize: 36,
              color: COLORS.accent,
              textShadow: `0 0 20px ${COLORS.accent}`,
            }}
          >
            →
          </div>
          <div
            style={{
              width: 320,
              height: 320,
              background:
                "radial-gradient(ellipse at 70% 70%, #818cf8 0%, #1e1b4b 50%, #030712 100%)",
              filter: `blur(${(1 - t) * 12}px)`,
              opacity: 0.5 + t * 0.5,
              borderRadius: 6,
              boxShadow: "0 0 40px rgba(129,140,248,0.3)",
            }}
          />
        </div>,
        "Transitions",
      );
    }
    case 5: {
      const captions: CaptionBlock[] = [
        { id: "cap1", startMs: 0, durationMs: 900, text: "welcome back to the channel" },
        { id: "cap2", startMs: 900, durationMs: 800, text: "big launch this week" },
        { id: "cap3", startMs: 1700, durationMs: 1000, text: "let's get into it", highlighted: t > 0.5 },
      ];
      return previewBox(
        <div
          style={{
            position: "absolute",
            inset: 0,
            background:
              "linear-gradient(135deg, #11171c 0%, #070a0d 100%)",
          }}
        >
          <div
            style={{
              position: "absolute",
              inset: 0,
              opacity: 0.7,
            }}
          >
            <SubjectPortrait frame={frame} type="talking" />
          </div>
          <div
            style={{
              position: "absolute",
              left: 32,
              right: 32,
              bottom: 80,
            }}
          >
            <FrameOSCaptions captions={captions} viewportMs={2700} />
          </div>
          <div
            style={{
              position: "absolute",
              top: 16,
              left: 16,
              padding: "6px 10px",
              borderRadius: 4,
              background: "rgba(139,92,246,0.18)",
              border: `1px solid ${COLORS.accent}`,
              color: COLORS.accent,
              fontFamily: TYPE.mono.family,
              fontSize: 12,
              letterSpacing: "0.12em",
              boxShadow: `0 0 18px ${COLORS.accentGlow}`,
            }}
          >
            FOUND: "launch"
          </div>
        </div>,
        "Captions + search",
      );
    }
    case 6: {
      const selectedIdx = t > 0.55 ? 3 : Math.floor(t * 10) % 6;
      return previewBox(
        <div
          style={{
            position: "absolute",
            inset: 0,
            background:
              "linear-gradient(135deg, #0e1218 0%, #06080b 100%)",
            display: "grid",
            gridTemplateColumns: "repeat(3, 1fr)",
            gridTemplateRows: "repeat(2, 1fr)",
            gap: 18,
            padding: 40,
            placeItems: "center",
          }}
        >
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <div
              key={i}
              style={{
                transform: `scale(${i === selectedIdx ? 1.04 : 0.92})`,
                filter: i === selectedIdx ? "none" : "saturate(0.6)",
              }}
            >
              <ThumbnailTile
                hue={(i * 53 + 220) % 360}
                selected={i === selectedIdx}
              />
            </div>
          ))}
        </div>,
        "Picking thumbnail",
      );
    }
    default:
      return previewBox(
        <div
          style={{
            position: "absolute",
            inset: 0,
            background: COLORS.bg,
          }}
        />,
        "—",
      );
  }
};

const Shell3D: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = spring({
    frame,
    fps,
    config: { ...SPRING_ARRIVE, damping: 220 },
  });
  const arrive = interpolate(t, [0, 1], [0, 1]);
  const yaw = interpolate(t, [0, 1], [10, 4]);
  const tilt = interpolate(t, [0, 1], [6, 4]);
  const z = interpolate(t, [0, 1], [-160, 0]);
  const wobble = Math.sin(frame / 90) * 1.2;

  return (
    <div
      style={{
        position: "absolute",
        inset: 0,
        transformStyle: "preserve-3d",
        opacity: arrive,
      }}
    >
      <div
        style={{
          position: "absolute",
          inset: "5% 6% 9% 6%",
          transformStyle: "preserve-3d",
          transform: `translate3d(0, 0, ${z}px) rotateX(${tilt}deg) rotateY(${yaw + wobble}deg)`,
        }}
      >
        <div
          style={{
            width: "100%",
            height: "100%",
            borderRadius: 22,
            background:
              "linear-gradient(135deg, rgba(12,12,18,0.92) 0%, rgba(8,8,14,0.88) 100%)",
            border: "1px solid rgba(255,255,255,0.10)",
            boxShadow: `
              0 60px 120px -30px rgba(0,0,0,0.85),
              0 0 0 1px rgba(255,255,255,0.04),
              0 0 120px ${COLORS.accentGlow}
            `,
            overflow: "hidden",
            display: "grid",
            gridTemplateColumns: "420px 1fr",
            gridTemplateRows: "1fr 140px",
            backdropFilter: "blur(20px)",
          }}
        >
          <div
            style={{
              gridRow: "1 / 3",
              gridColumn: 1,
              borderRight: "1px solid rgba(255,255,255,0.06)",
            }}
          >
            <ChatPanel />
          </div>
          <div style={{ gridRow: 1, gridColumn: 2, padding: 22 }}>
            <PreviewForFrame />
          </div>
          <div
            style={{
              gridRow: 2,
              gridColumn: 2,
              borderTop: "1px solid rgba(255,255,255,0.06)",
            }}
          >
            <TimelineForFrame />
          </div>
        </div>
      </div>
    </div>
  );
};

const TopGlowBar: React.FC = () => {
  const frame = useCurrentFrame();
  const slide = Math.sin(frame / 40) * 0.4 + 0.5;
  return (
    <div
      style={{
        position: "absolute",
        top: "8%",
        left: 0,
        right: 0,
        height: 2,
        background: `linear-gradient(90deg, transparent ${slide * 60}%, ${COLORS.accent} ${slide * 60 + 18}%, transparent ${slide * 60 + 36}%)`,
        opacity: 0.35,
        filter: "blur(1px)",
      }}
    />
  );
};

const ClipFromFrame: React.FC<{ i: number }> = ({ i }) => {
  const frame = useCurrentFrame();
  const sx = random(`fly${i}`);
  const sy = random(`flyy${i}`);
  const speed = 60 + sx * 100;
  const x = ((frame * speed) / 100) % 120 - 10;
  return (
    <div
      style={{
        position: "absolute",
        left: `${x}%`,
        top: `${sy * 80 + 10}%`,
        width: 90,
        height: 50,
        background: `linear-gradient(135deg, hsl(${(i * 47) % 360} 60% 40%), hsl(${((i * 47) + 30) % 360} 60% 22%))`,
        border: "1px solid rgba(255,255,255,0.1)",
        borderRadius: 4,
        opacity: 0.18,
        transform: `rotate(${(sx - 0.5) * 12}deg)`,
        filter: "blur(1px)",
      }}
    />
  );
};

export const MagicMontage: React.FC = () => {
  return (
    <AbsoluteFill
      style={{
        background: COLORS.bg,
        fontFamily: TYPE.display.family,
        perspective: "1800px",
      }}
    >
      <Nebula variant="magic" />
      <SynthGrid intensity={0.9} speed={0.8} />
      <Particles count={70} seed="mag" />
      <div style={{ position: "absolute", inset: 0, opacity: 0.4 }}>
        {Array.from({ length: 8 }).map((_, i) => (
          <ClipFromFrame key={i} i={i} />
        ))}
      </div>
      <Shell3D />
      <TopGlowBar />
      <ScanLines opacity={0.05} />
    </AbsoluteFill>
  );
};
