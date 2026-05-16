import React from "react";
import { AbsoluteFill, Sequence } from "remotion";
import { GrainNoise, ImpactFlash, SmashText } from "../primitives";

const STATEMENTS = [
  { text: "6 hours.", color: "rgba(255,255,255,0.95)" },
  { text: "47 clips.", color: "rgba(255,255,255,0.95)" },
  { text: "one prompt.", color: "rgba(167,139,250,1)" },
];

const STATEMENT_FRAMES = 22;
const HOLD_FRAMES = 2;

export const HookSequence: React.FC = () => {
  return (
    <AbsoluteFill style={{ background: "#040407" }}>
      <div
        style={{
          position: "absolute",
          inset: 0,
          background:
            "radial-gradient(ellipse 80% 60% at 50% 50%, rgba(30,16,50,0.35) 0%, transparent 70%)",
        }}
      />
      {STATEMENTS.map((s, i) => {
        const start = i * (STATEMENT_FRAMES + HOLD_FRAMES);
        return (
          <React.Fragment key={i}>
            <Sequence from={start} durationInFrames={STATEMENT_FRAMES}>
              <SmashText
                text={s.text}
                startFrame={0}
                fontSize={260}
                fontWeight={900}
                letterSpacing="-0.055em"
                color={s.color}
                uppercase={false}
              />
            </Sequence>
            <Sequence
              from={start + STATEMENT_FRAMES - 1}
              durationInFrames={HOLD_FRAMES + 1}
            >
              <ImpactFlash startFrame={0} durationFrames={3} peakAlpha={0.85} />
            </Sequence>
          </React.Fragment>
        );
      })}
      <GrainNoise opacity={0.07} />
    </AbsoluteFill>
  );
};
