import React from "react";
import {
  AbsoluteFill,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { COLORS, TYPE } from "@frameos/brand";
import { GrainNoise, ImpactFlash, ScreenShake, WhipPan } from "../primitives";

export const BeatDrop: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const startAt = 3;
  const local = Math.max(0, frame - startAt);

  const spr = spring({
    frame: local,
    fps,
    config: { damping: 9, stiffness: 240, mass: 0.55 },
  });
  const scale = 0.78 + (1.0 - 0.78) * spr;
  const lift = (1 - spr) * 22;
  const motionBlur = Math.max(0, 26 - local * 2.4);
  const ab = 28 * Math.exp(-local / 7);
  const textOpacity = Math.min(1, local / 2.2);

  const blinkOn = Math.floor(frame / 7) % 2 === 0 ? 1 : 0;
  const cursorOpacity = Math.min(1, Math.max(0, frame - 20) / 4) * blinkOn;

  return (
    <AbsoluteFill style={{ background: "#040407" }}>
      <div
        style={{
          position: "absolute",
          inset: 0,
          background:
            "radial-gradient(ellipse 60% 50% at 50% 50%, rgba(80,40,130,0.45) 0%, transparent 70%)",
        }}
      />
      <ScreenShake
        triggerFrame={startAt}
        durationFrames={18}
        amount={22}
        frequency={0.8}
      >
        <AbsoluteFill
          style={{ alignItems: "center", justifyContent: "center" }}
        >
          <div
            style={{
              fontFamily: TYPE.mono.family,
              fontSize: 220,
              fontWeight: 700,
              letterSpacing: "-0.04em",
              color: "rgba(255,255,255,0.98)",
              transform: `translate3d(0, ${lift}px, 0) scale(${scale})`,
              opacity: textOpacity,
              filter: motionBlur > 0.4 ? `blur(${motionBlur}px)` : "none",
              textShadow: `
                ${ab}px 0 0 ${COLORS.accent},
                ${-ab}px 0 0 rgba(56,189,248,0.85),
                0 0 ${80 + ab * 5}px rgba(167,139,250,0.5)
              `,
              display: "flex",
              alignItems: "center",
              willChange: "transform, filter",
            }}
          >
            <span>/auto-edit</span>
            <span
              style={{
                display: "inline-block",
                width: 12,
                height: 180,
                background: COLORS.accent,
                marginLeft: 14,
                opacity: cursorOpacity,
                boxShadow: `0 0 32px ${COLORS.accent}`,
              }}
            />
          </div>
        </AbsoluteFill>
      </ScreenShake>
      <ImpactFlash
        startFrame={startAt}
        durationFrames={11}
        peakAlpha={0.95}
        decay={3.2}
      />
      <ImpactFlash
        startFrame={28}
        durationFrames={6}
        peakAlpha={0.55}
        decay={3.5}
      />
      <WhipPan
        triggerFrame={30}
        durationFrames={6}
        direction="right"
        intensity={150}
      />
      <GrainNoise opacity={0.08} />
    </AbsoluteFill>
  );
};
