import React from "react";
import {
  AbsoluteFill,
  interpolate,
  OffthreadVideo,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
  Easing,
} from "remotion";
import { COLORS, TYPE } from "@frameos/brand";
import { CharByChar, WordByWord } from "../primitives";

export const ColdOpen: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const breathOpen = interpolate(frame, [0, 16], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.bezier(0.22, 1, 0.36, 1),
  });
  const dollarSpr = spring({
    frame: Math.max(0, frame - 32),
    fps,
    config: { damping: 22, stiffness: 110, mass: 0.7 },
  });
  const commandSpr = spring({
    frame: Math.max(0, frame - 38),
    fps,
    config: { damping: 22, stiffness: 110, mass: 0.7 },
  });
  const exit = spring({
    frame: Math.max(0, frame - 114),
    fps,
    config: { damping: 22, stiffness: 120, mass: 0.6 },
  });

  const containerOpacity = breathOpen * (1 - exit);
  const containerScale = 0.97 + 0.03 * breathOpen;
  const containerY = (1 - breathOpen) * 14;
  const footageOpacity = breathOpen * (1 - exit * 0.6);

  return (
    <AbsoluteFill style={{ background: "#040407" }}>
      <AbsoluteFill style={{ opacity: footageOpacity * 0.95 }}>
        <OffthreadVideo
          src={staticFile("footage/purple-light-leak.mp4")}
          muted
          style={{
            width: "100%",
            height: "100%",
            objectFit: "cover",
            mixBlendMode: "screen",
            transform: "scale(1.2)",
            filter: "saturate(0.9) brightness(0.9)",
          }}
        />
      </AbsoluteFill>
      <AbsoluteFill style={{ opacity: footageOpacity * 0.45 }}>
        <OffthreadVideo
          src={staticFile("footage/light-leak-bokeh.mp4")}
          muted
          style={{
            width: "100%",
            height: "100%",
            objectFit: "cover",
            mixBlendMode: "screen",
            transform: "scale(1.3)",
          }}
        />
      </AbsoluteFill>
      <AbsoluteFill style={{ opacity: footageOpacity * 0.4 }}>
        <OffthreadVideo
          src={staticFile("footage/bokeh-dots.mp4")}
          muted
          style={{
            width: "100%",
            height: "100%",
            objectFit: "cover",
            mixBlendMode: "screen",
            filter: "blur(0.8px) saturate(0.7) hue-rotate(-20deg)",
            transform: "scale(1.4)",
          }}
        />
      </AbsoluteFill>
      <AbsoluteFill
        style={{
          background:
            "radial-gradient(ellipse 55% 40% at 50% 50%, rgba(4,4,7,0.92) 0%, rgba(4,4,7,0.6) 30%, transparent 65%)",
        }}
      />
      <AbsoluteFill
        style={{
          background:
            "radial-gradient(ellipse 110% 90% at 50% 50%, transparent 25%, rgba(4,4,7,0.5) 75%, rgba(4,4,7,0.88) 100%)",
        }}
      />
      <AbsoluteFill
        style={{
          alignItems: "center",
          justifyContent: "center",
          flexDirection: "column",
          gap: 44,
          zIndex: 5,
        }}
      >
        <div
          style={{
            opacity: containerOpacity,
            transform: `translateY(${containerY}px) scale(${containerScale})`,
            fontFamily: TYPE.mono.family,
            fontSize: 80,
            fontWeight: 500,
            color: "rgba(248,248,250,0.98)",
            letterSpacing: "-0.022em",
            display: "flex",
            alignItems: "center",
            gap: 28,
            textShadow:
              "0 0 32px rgba(196,132,252,0.55), 0 0 80px rgba(167,139,250,0.32), 0 2px 14px rgba(0,0,0,0.6)",
            willChange: "transform, opacity",
          }}
        >
          <span
            style={{
              color: COLORS.muted,
              fontSize: 66,
              opacity: dollarSpr * 0.88,
              transform: `translateY(${(1 - dollarSpr) * 8}px)`,
              display: "inline-block",
            }}
          >
            $
          </span>
          <span
            style={{
              opacity: commandSpr,
              transform: `translateY(${(1 - commandSpr) * 8}px)`,
              display: "inline-flex",
              alignItems: "center",
            }}
          >
            <CharByChar
              text="frameos"
              startFrame={40}
              charsPerSecond={18}
              fps={fps}
              caretColor={COLORS.accent}
              style={{ color: "rgba(248,248,250,0.98)" }}
            />
          </span>
        </div>
        <div
          style={{
            opacity: containerOpacity * 0.95,
            fontFamily: TYPE.display.family,
            fontSize: 26,
            fontWeight: 400,
            color: "rgba(255,255,255,0.8)",
            letterSpacing: "0.04em",
            maxWidth: 1200,
            textAlign: "center",
            lineHeight: 1.4,
            textShadow:
              "0 0 24px rgba(167,139,250,0.5), 0 2px 10px rgba(0,0,0,0.7)",
          }}
        >
          <WordByWord
            text="the operating system for ai native video editing"
            startFrame={78}
            staggerFrames={3}
          />
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
