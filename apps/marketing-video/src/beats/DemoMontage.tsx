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
import { Waveform } from "@frameos/ui-mocks";
import {
  GrainNoise,
  ImpactFlash,
  IntelligenceBackdrop,
  MouseCursor,
  WhipPan,
} from "../primitives";

const BEAT = 108;

const PROMPTS = [
  { text: "cut to 60s vlog", label: "AUTO-CUT · 47 → 8 CLIPS" },
  { text: "add b-roll on the mountain", label: "B-ROLL · VEO 3 GENERATED" },
  { text: "make it cinematic", label: "CINEMATIC LUT · APPLIED" },
  { text: "score it. pensive but hopeful.", label: "SCORE · 92 BPM · GEMINI" },
  { text: "pick a thumbnail", label: "THUMBNAIL · PICKED" },
];

const PromptOverlay: React.FC<{ text: string; localFrame: number }> = ({
  text,
  localFrame,
}) => {
  const t = localFrame;
  const { fps } = useVideoConfig();
  if (t < 0 || t > 30) return null;
  const spr = spring({
    frame: t,
    fps,
    config: { damping: 10, stiffness: 220, mass: 0.55 },
  });
  const scale = 0.82 + (1.0 - 0.82) * spr;
  const lift = (1 - spr) * 18;
  const motionBlur = Math.max(0, 22 - t * 2.5);
  const opacity = interpolate(t, [0, 3, 22, 30], [0, 1, 1, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.bezier(0.4, 0, 0.6, 1),
  });
  const dimOpacity = interpolate(t, [0, 3, 22, 30], [0, 1, 1, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const ab = 22 * Math.exp(-t / 7);
  return (
    <>
      <div
        style={{
          position: "absolute",
          inset: 0,
          background: "rgba(0,0,0,0.6)",
          backdropFilter: "blur(6px)",
          opacity: dimOpacity,
          zIndex: 20,
        }}
      />
      <div
        style={{
          position: "absolute",
          inset: 0,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          zIndex: 21,
          opacity,
        }}
      >
        <div
          style={{
            fontFamily: TYPE.display.family,
            fontSize: 140,
            fontWeight: 900,
            letterSpacing: "-0.045em",
            lineHeight: 1,
            color: "rgba(255,255,255,0.98)",
            transform: `translate3d(0, ${lift}px, 0) scale(${scale})`,
            filter: motionBlur > 0.4 ? `blur(${motionBlur}px)` : "none",
            padding: "0 80px",
            textAlign: "center",
            textShadow: `
              ${ab}px 0 0 ${COLORS.accent},
              ${-ab}px 0 0 rgba(56,189,248,0.85),
              0 0 ${60 + ab * 4}px rgba(167,139,250,0.45)
            `,
            maxWidth: "85%",
            willChange: "transform, filter",
          }}
        >
          "{text}"
        </div>
      </div>
    </>
  );
};

const ResultLabel: React.FC<{ text: string; localFrame: number }> = ({
  text,
  localFrame,
}) => {
  const t = localFrame;
  if (t < 90) return null;
  const opacity = interpolate(t, [90, 98], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  return (
    <div
      style={{
        position: "absolute",
        bottom: 80,
        left: 0,
        right: 0,
        textAlign: "center",
        zIndex: 22,
        opacity,
      }}
    >
      <div
        style={{
          display: "inline-block",
          padding: "10px 22px",
          borderRadius: 8,
          background: "rgba(20,16,32,0.88)",
          backdropFilter: "blur(20px) saturate(1.4)",
          border: `1px solid ${COLORS.accent}`,
          boxShadow: `0 20px 50px -10px rgba(0,0,0,0.6), 0 0 30px rgba(139,92,246,0.3)`,
          fontFamily: TYPE.mono.family,
          fontSize: 16,
          color: "rgba(255,255,255,0.95)",
          letterSpacing: "0.22em",
        }}
      >
        {text}
      </div>
    </div>
  );
};

const TimelineCutView: React.FC<{ localFrame: number }> = ({ localFrame }) => {
  const t = (localFrame - 28) / 60;
  const initialCount = 28;
  const finalCount = 8;
  const cutProgress = Math.max(0, Math.min(1, t));
  const visibleCount = Math.round(
    initialCount - (initialCount - finalCount) * cutProgress,
  );
  return (
    <AbsoluteFill style={{ background: "#06080d" }}>
      <div
        style={{
          position: "absolute",
          left: 60,
          right: 60,
          top: "26%",
          fontFamily: TYPE.mono.family,
          fontSize: 13,
          color: "rgba(255,255,255,0.45)",
          letterSpacing: "0.24em",
          textTransform: "uppercase",
          marginBottom: 18,
        }}
      >
        timeline · {String(Math.round(60 - cutProgress * 0)).padStart(2, "0")}s · {visibleCount} clips
      </div>
      <div
        style={{
          position: "absolute",
          left: 60,
          right: 60,
          top: "32%",
          display: "flex",
          gap: 6,
          flexWrap: "wrap",
        }}
      >
        {Array.from({ length: initialCount }).map((_, i) => {
          const removed = i >= visibleCount;
          const hue = (i * 19 + 240) % 360;
          const fadeOut = interpolate(t, [(i / 28), (i / 28) + 0.1], [1, removed ? 0.06 : 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          });
          const collapse = interpolate(t, [(i / 28) + 0.05, (i / 28) + 0.18], [1, removed ? 0.2 : 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          });
          return (
            <div
              key={i}
              style={{
                width: 60,
                height: 180 * collapse,
                borderRadius: 3,
                background: removed
                  ? "rgba(255,255,255,0.04)"
                  : `linear-gradient(180deg, hsl(${hue} 50% 36%) 0%, hsl(${hue} 60% 20%) 100%)`,
                border: "1px solid rgba(255,255,255,0.06)",
                boxShadow: removed
                  ? "none"
                  : "inset 0 1px 0 rgba(255,255,255,0.1), 0 4px 12px rgba(0,0,0,0.4)",
                opacity: fadeOut,
              }}
            />
          );
        })}
      </div>
      <div
        style={{
          position: "absolute",
          left: 60,
          top: "calc(32% - 14px)",
          width: 2,
          height: 220,
          background: COLORS.accent,
          boxShadow: `0 0 14px ${COLORS.accent}`,
          transform: `translateX(${cutProgress * 480}px)`,
        }}
      />
      <MouseCursor
        path={[
          { frame: 28, x: 50, y: 75 },
          { frame: 60, x: 30, y: 45 },
          { frame: 90, x: 18, y: 40 },
        ]}
      />
    </AbsoluteFill>
  );
};

const BrollView: React.FC<{ localFrame: number }> = ({ localFrame }) => {
  const t = Math.max(0, Math.min(1, (localFrame - 28) / 60));
  const swap = t < 0.5 ? 0 : (t - 0.5) * 2;
  return (
    <AbsoluteFill style={{ background: "#04050a" }}>
      <div
        style={{
          position: "absolute",
          inset: "8% 60px 16% 60px",
          borderRadius: 12,
          overflow: "hidden",
          border: "1px solid rgba(255,255,255,0.06)",
          boxShadow: "0 30px 80px -20px rgba(0,0,0,0.7)",
        }}
      >
        <div style={{ position: "absolute", inset: 0, opacity: 1 - swap }}>
          <div
            style={{
              position: "absolute",
              inset: 0,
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
                top: "18%",
                left: "50%",
                transform: "translateX(-50%)",
                width: 360,
                height: 460,
                borderRadius: "46% 46% 50% 50%",
                background:
                  "radial-gradient(ellipse 70% 80% at 35% 35%, rgba(255,215,180,0.88) 0%, rgba(180,130,90,0.55) 45%, rgba(70,40,28,0.85) 80%, transparent 100%)",
                filter: "blur(1.4px)",
              }}
            />
          </div>
        </div>
        <div style={{ position: "absolute", inset: 0, opacity: swap }}>
          <div
            style={{
              position: "absolute",
              inset: 0,
              background:
                "linear-gradient(180deg, #0d1a26 0%, #08131c 40%, #070f17 100%)",
            }}
          />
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
              top: "18%",
              right: "22%",
              width: 300,
              height: 300,
              borderRadius: "50%",
              background:
                "radial-gradient(circle, rgba(255,220,170,0.35) 0%, rgba(255,180,120,0.14) 40%, transparent 70%)",
              filter: "blur(12px)",
            }}
          />
        </div>
        <div
          style={{
            position: "absolute",
            top: 18,
            left: 22,
            padding: "5px 12px",
            borderRadius: 4,
            background: "rgba(0,0,0,0.55)",
            backdropFilter: "blur(14px)",
            color: "rgba(255,255,255,0.92)",
            fontFamily: TYPE.mono.family,
            fontSize: 11,
            letterSpacing: "0.22em",
            textTransform: "uppercase",
            border: "1px solid rgba(255,255,255,0.1)",
          }}
        >
          {swap < 0.5 ? "interview · take 3" : "b-roll · drone · mountain"}
        </div>
      </div>
    </AbsoluteFill>
  );
};

const ColorGradeView: React.FC<{ localFrame: number }> = ({ localFrame }) => {
  const t = Math.max(0, Math.min(1, (localFrame - 28) / 60));
  const warm = t;
  return (
    <AbsoluteFill style={{ background: "#04050a" }}>
      <div
        style={{
          position: "absolute",
          inset: "8% 60px 16% 60px",
          borderRadius: 12,
          overflow: "hidden",
          border: "1px solid rgba(255,255,255,0.06)",
          boxShadow: "0 30px 80px -20px rgba(0,0,0,0.7)",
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
            top: "18%",
            left: "50%",
            transform: "translateX(-50%)",
            width: 360,
            height: 460,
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
            background: `linear-gradient(135deg, rgba(255,150,80,${0.15 + warm * 0.4}) 0%, rgba(140,60,100,${0.1 + warm * 0.25}) 100%)`,
            mixBlendMode: "overlay",
          }}
        />
        <div
          style={{
            position: "absolute",
            inset: 0,
            background: `linear-gradient(180deg, transparent 60%, rgba(40,18,30,${warm * 0.3}) 100%)`,
            mixBlendMode: "multiply",
          }}
        />
        <div
          style={{
            position: "absolute",
            top: 24,
            right: 24,
            display: "flex",
            flexDirection: "column",
            gap: 6,
            padding: 14,
            background: "rgba(20,16,32,0.88)",
            backdropFilter: "blur(18px)",
            borderRadius: 10,
            border: "1px solid rgba(255,255,255,0.08)",
            transform: `translateX(${(1 - t) * 60}px)`,
            opacity: t,
          }}
        >
          {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => {
            const offset = (warm * 30) * (1 - Math.abs(0.5 - i / 7) * 2);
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
        <div
          style={{
            position: "absolute",
            top: 18,
            left: 22,
            padding: "5px 12px",
            borderRadius: 4,
            background: "rgba(0,0,0,0.6)",
            backdropFilter: "blur(14px)",
            color: "rgba(255,255,255,0.92)",
            fontFamily: TYPE.mono.family,
            fontSize: 11,
            letterSpacing: "0.22em",
            textTransform: "uppercase",
            border: "1px solid rgba(255,255,255,0.1)",
          }}
        >
          LUT · cinematic.cube
        </div>
      </div>
    </AbsoluteFill>
  );
};

const ScoreView: React.FC<{ localFrame: number }> = ({ localFrame }) => {
  const t = Math.max(0, Math.min(1, (localFrame - 28) / 60));
  return (
    <AbsoluteFill style={{ background: "#060509" }}>
      <div
        style={{
          position: "absolute",
          inset: "10% 60px 14% 60px",
          borderRadius: 12,
          overflow: "hidden",
          border: "1px solid rgba(255,255,255,0.06)",
          background:
            "radial-gradient(ellipse 70% 50% at 50% 50%, #1a1428 0%, #0a0612 100%)",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          gap: 40,
        }}
      >
        <div
          style={{
            fontFamily: TYPE.mono.family,
            fontSize: 16,
            color: "rgba(255,255,255,0.5)",
            letterSpacing: "0.34em",
            textTransform: "uppercase",
          }}
        >
          pensive · hopeful · 92 bpm
        </div>
        <div style={{ width: "80%" }}>
          <Waveform bars={80} progress={t} height={160} />
        </div>
        <div
          style={{
            display: "flex",
            gap: 12,
            alignItems: "center",
            fontFamily: TYPE.mono.family,
            fontSize: 13,
            color: "rgba(255,255,255,0.55)",
            letterSpacing: "0.22em",
            textTransform: "uppercase",
          }}
        >
          <span
            style={{
              width: 10,
              height: 10,
              borderRadius: "50%",
              background: COLORS.accent,
              boxShadow: `0 0 20px ${COLORS.accent}`,
            }}
          />
          generating · gemini
        </div>
      </div>
    </AbsoluteFill>
  );
};

const ThumbnailView: React.FC<{ localFrame: number }> = ({ localFrame }) => {
  const t = Math.max(0, Math.min(1, (localFrame - 28) / 60));
  const flicker = Math.floor(t * 14) % 6;
  const selectedIdx = t > 0.7 ? 4 : flicker;
  return (
    <AbsoluteFill style={{ background: "#04060a" }}>
      <div
        style={{
          position: "absolute",
          inset: "8% 60px 14% 60px",
          display: "grid",
          gridTemplateColumns: "repeat(3, 1fr)",
          gridTemplateRows: "repeat(2, 1fr)",
          gap: 24,
          placeItems: "center",
        }}
      >
        {[0, 1, 2, 3, 4, 5].map((i) => {
          const isSel = i === selectedIdx;
          const hue = (i * 67 + 240) % 360;
          return (
            <div
              key={i}
              style={{
                width: 320,
                height: 180,
                borderRadius: 8,
                background: `
                  radial-gradient(ellipse 60% 50% at 35% 40%, hsl(${hue} 60% 50%) 0%, hsl(${(hue + 50) % 360} 50% 22%) 70%, hsl(${(hue + 30) % 360} 40% 14%) 100%)
                `,
                boxShadow: isSel
                  ? `0 0 0 4px ${COLORS.accent}, 0 0 80px rgba(167,139,250,0.5), 0 20px 50px rgba(0,0,0,0.5)`
                  : "0 10px 30px rgba(0,0,0,0.4), inset 0 1px 0 rgba(255,255,255,0.08)",
                transform: `scale(${isSel ? 1.08 : 0.94})`,
                filter: isSel ? "none" : "saturate(0.6) brightness(0.65)",
                opacity: isSel ? 1 : 0.7,
                border: "1px solid rgba(255,255,255,0.06)",
                position: "relative",
                overflow: "hidden",
              }}
            >
              {isSel && (
                <div
                  style={{
                    position: "absolute",
                    top: 10,
                    right: 10,
                    padding: "3px 8px",
                    borderRadius: 4,
                    background: COLORS.accent,
                    fontFamily: TYPE.mono.family,
                    fontSize: 9,
                    color: "#fff",
                    letterSpacing: "0.18em",
                    fontWeight: 600,
                  }}
                >
                  PICKED
                </div>
              )}
            </div>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};

const BeatView: React.FC<{ beat: number; localFrame: number }> = ({
  beat,
  localFrame,
}) => {
  switch (beat) {
    case 0:
      return <TimelineCutView localFrame={localFrame} />;
    case 1:
      return <BrollView localFrame={localFrame} />;
    case 2:
      return <ColorGradeView localFrame={localFrame} />;
    case 3:
      return <ScoreView localFrame={localFrame} />;
    case 4:
      return <ThumbnailView localFrame={localFrame} />;
    default:
      return null;
  }
};

export const DemoMontage: React.FC = () => {
  const frame = useCurrentFrame();
  const beat = Math.min(4, Math.floor(frame / BEAT));
  const localFrame = frame % BEAT;
  const prompt = PROMPTS[beat]!;
  const promptImpactFrame = beat * BEAT + 2;
  const actionImpactFrame = beat * BEAT + 28;

  return (
    <AbsoluteFill style={{ background: "#04050a" }}>
      <IntelligenceBackdrop intensity={0.45} />
      <BeatView beat={beat} localFrame={localFrame} />
      <PromptOverlay text={prompt.text} localFrame={localFrame} />
      <ResultLabel text={prompt.label} localFrame={localFrame} />
      <ImpactFlash
        startFrame={promptImpactFrame}
        durationFrames={9}
        peakAlpha={0.6}
        decay={3.4}
      />
      <ImpactFlash
        startFrame={actionImpactFrame}
        durationFrames={8}
        peakAlpha={0.5}
        decay={3.5}
      />
      {[1, 2, 3, 4].map((b) => (
        <WhipPan
          key={b}
          triggerFrame={b * BEAT - 4}
          durationFrames={8}
          direction={b % 2 === 0 ? "right" : "left"}
          intensity={110}
        />
      ))}
      <GrainNoise opacity={0.05} />
    </AbsoluteFill>
  );
};
