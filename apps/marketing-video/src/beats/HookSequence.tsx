import React from "react";
import { AbsoluteFill, Sequence } from "remotion";
import { GrainNoise, ImpactFlash, SmashText, WhipPan } from "../primitives";

const STATEMENTS = [
  { text: "6 hours.", color: "rgba(255,255,255,0.98)" },
  { text: "47 clips.", color: "rgba(255,255,255,0.98)" },
  { text: "one prompt.", color: "rgba(167,139,250,1)" },
];

const SLOT = 32;

export const HookSequence: React.FC = () => {
  return (
    <AbsoluteFill style={{ background: "#040407" }}>
      <div
        style={{
          position: "absolute",
          inset: 0,
          background:
            "radial-gradient(ellipse 80% 60% at 50% 50%, rgba(40,20,70,0.35) 0%, transparent 70%)",
        }}
      />
      {STATEMENTS.map((s, i) => {
        const start = i * SLOT;
        return (
          <React.Fragment key={i}>
            <Sequence from={start} durationInFrames={SLOT}>
              <SmashText
                text={s.text}
                startFrame={0}
                fontSize={i === 2 ? 240 : 270}
                fontWeight={900}
                letterSpacing="-0.055em"
                color={s.color}
                accentColor={
                  i === 2 ? "rgba(244,114,182,1)" : "rgba(167,139,250,1)"
                }
              />
            </Sequence>
            <Sequence from={start} durationInFrames={SLOT}>
              <ImpactFlash
                startFrame={0}
                durationFrames={9}
                peakAlpha={0.6}
                decay={3.4}
              />
            </Sequence>
            {i < STATEMENTS.length - 1 && (
              <Sequence from={start + SLOT - 6} durationInFrames={10}>
                <WhipPan
                  triggerFrame={0}
                  durationFrames={9}
                  direction="right"
                  intensity={90}
                />
              </Sequence>
            )}
          </React.Fragment>
        );
      })}
      <GrainNoise opacity={0.07} />
    </AbsoluteFill>
  );
};
