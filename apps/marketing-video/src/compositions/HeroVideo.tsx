import React from "react";
import { AbsoluteFill, Sequence } from "remotion";
import {
  BeatDrop,
  BeforeAfter,
  CTAEnd,
  DemoMontage,
  HookSequence,
  ProblemFlash,
  WordmarkSmash,
} from "../beats";
import { AudioTrack } from "../audioTrack";
import { WhipPan } from "../primitives";
import type { HeroVideoProps } from "../schema";

export const HeroVideo: React.FC<HeroVideoProps> = ({ tagline, wordmark }) => {
  return (
    <AbsoluteFill style={{ background: "#040407" }}>
      <Sequence from={0} durationInFrames={72} layout="none">
        <HookSequence />
      </Sequence>
      <Sequence from={72} durationInFrames={72} layout="none">
        <ProblemFlash />
      </Sequence>
      <Sequence from={144} durationInFrames={36} layout="none">
        <BeatDrop />
      </Sequence>
      <Sequence from={180} durationInFrames={540} layout="none">
        <DemoMontage />
      </Sequence>
      <Sequence from={720} durationInFrames={90} layout="none">
        <BeforeAfter />
      </Sequence>
      <Sequence from={810} durationInFrames={60} layout="none">
        <WordmarkSmash wordmark={wordmark} tagline={tagline} />
      </Sequence>
      <Sequence from={870} durationInFrames={30} layout="none">
        <CTAEnd />
      </Sequence>
      <WhipPan
        triggerFrame={68}
        durationFrames={10}
        direction="right"
        intensity={140}
      />
      <WhipPan
        triggerFrame={140}
        durationFrames={10}
        direction="left"
        intensity={140}
      />
      <WhipPan
        triggerFrame={716}
        durationFrames={10}
        direction="right"
        intensity={160}
      />
      <WhipPan
        triggerFrame={806}
        durationFrames={12}
        direction="up"
        intensity={180}
      />
      <WhipPan
        triggerFrame={866}
        durationFrames={10}
        direction="right"
        intensity={120}
      />
      <AudioTrack />
    </AbsoluteFill>
  );
};
