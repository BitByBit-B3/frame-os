import React from "react";
import {
  AbsoluteFill,
  interpolate,
  useCurrentFrame,
  useVideoConfig,
  Easing,
} from "remotion";
import { COLORS, ENTRANCE, TYPE, loadBrandFonts } from "@frameos/brand";
import {
  FrameOSShell,
  FrameOSChat,
  FrameOSTimeline,
  FrameOSPreview,
  FrameOSCaptions,
  Waveform,
  LUTBars,
  ThumbnailTile,
  type Message,
  type Clip,
  type CaptionBlock,
} from "@frameos/ui-mocks";
import { FilmGrain } from "../primitives";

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
  const clipCount = beat === 0 ? Math.min(8, Math.floor(frame / 7) + 1) : 8;
  const clips: Clip[] = Array.from({ length: clipCount }).map((_, i) => ({
    id: `c${i}`,
    startMs: i * 7000,
    durationMs: 6500,
    thumbnailHue: (i * 47) % 360,
  }));
  return (
    <FrameOSTimeline
      clips={clips}
      playheadMs={(frame / BEAT_FRAMES) * 8000}
      viewportMs={60000}
    />
  );
};

const PreviewForFrame: React.FC = () => {
  const frame = useCurrentFrame();
  const beat = Math.floor(frame / BEAT_FRAMES);
  const local = frame % BEAT_FRAMES;
  const t = local / BEAT_FRAMES;

  switch (beat) {
    case 0:
      return (
        <FrameOSPreview
          label="Cutting"
          background="linear-gradient(135deg,#221,#0c0c10)"
        />
      );
    case 1:
      return (
        <FrameOSPreview
          label={t < 0.5 ? "Talking head" : "B-roll: mountain drone"}
          background={
            t < 0.5
              ? "linear-gradient(135deg,#3a2b22,#181010)"
              : "linear-gradient(135deg,#1d3a4a,#0d1820)"
          }
        />
      );
    case 2:
      return (
        <FrameOSPreview
          label="Cinematic LUT"
          background={`linear-gradient(135deg, hsl(20 ${20 + t * 50}% 25%), hsl(${30 - t * 20} 30% 12%))`}
        >
          <div style={{ position: "absolute", top: 16, right: 16 }}>
            <LUTBars shift={t * 2 - 1} />
          </div>
        </FrameOSPreview>
      );
    case 3:
      return (
        <FrameOSPreview
          label="Score: pensive_hopeful.mp3"
          background="linear-gradient(135deg,#15151c,#0a0a0e)"
        >
          <div
            style={{
              position: "absolute",
              left: 0,
              right: 0,
              bottom: 60,
              display: "flex",
              justifyContent: "center",
            }}
          >
            <Waveform bars={48} progress={t} height={80} />
          </div>
        </FrameOSPreview>
      );
    case 4:
      return (
        <FrameOSPreview
          label="Generating transitions"
          background="linear-gradient(135deg,#1c1010,#0a0608)"
        >
          <div
            style={{
              position: "absolute",
              inset: 60,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: t * 40,
            }}
          >
            <div
              style={{
                width: 240,
                height: 240,
                background: "linear-gradient(135deg,#2a3,#161)",
                filter: `blur(${t * 6}px)`,
                opacity: 1 - t * 0.3,
              }}
            />
            <div
              style={{
                width: 240,
                height: 240,
                background: "linear-gradient(135deg,#43e,#216)",
                filter: `blur(${(1 - t) * 6}px)`,
                opacity: 0.5 + t * 0.5,
              }}
            />
          </div>
        </FrameOSPreview>
      );
    case 5: {
      const captions: CaptionBlock[] = [
        { id: "cap1", startMs: 0, durationMs: 800, text: "Welcome back to the channel" },
        { id: "cap2", startMs: 1000, durationMs: 800, text: "Big launch this week" },
        { id: "cap3", startMs: 2000, durationMs: 700, text: "Let's get into it", highlighted: t > 0.5 },
      ];
      return (
        <FrameOSPreview
          label="Captions + search"
          background="linear-gradient(135deg,#11171c,#070a0d)"
        >
          <div style={{ position: "absolute", left: 24, right: 24, bottom: 100 }}>
            <FrameOSCaptions captions={captions} viewportMs={3000} />
          </div>
        </FrameOSPreview>
      );
    }
    case 6: {
      const selectedIdx = t > 0.6 ? 3 : Math.floor(t * 8) % 6;
      return (
        <FrameOSPreview
          label="Picking thumbnail"
          background="linear-gradient(135deg,#0e1218,#06080b)"
        >
          <div
            style={{
              position: "absolute",
              inset: 60,
              display: "grid",
              gridTemplateColumns: "repeat(3, 1fr)",
              gridTemplateRows: "repeat(2, 1fr)",
              gap: 16,
              placeItems: "center",
            }}
          >
            {[0, 1, 2, 3, 4, 5].map((i) => (
              <ThumbnailTile
                key={i}
                hue={(i * 53) % 360}
                selected={i === selectedIdx}
              />
            ))}
          </div>
        </FrameOSPreview>
      );
    }
    default:
      return <FrameOSPreview label="" />;
  }
};

const Assembly: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = interpolate(frame, [0, fps * 0.8], [0, 1], {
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
        width: "100%",
        height: "100%",
        opacity: t,
        transform: `scale(${0.96 + t * 0.04})`,
      }}
    >
      <FrameOSShell
        left={<ChatPanel />}
        preview={<PreviewForFrame />}
        timeline={<TimelineForFrame />}
      />
    </div>
  );
};

export const MagicMontage: React.FC = () => {
  return (
    <AbsoluteFill style={{ background: COLORS.bg, fontFamily: TYPE.display.family }}>
      <Assembly />
      <FilmGrain opacity={0.04} />
    </AbsoluteFill>
  );
};
