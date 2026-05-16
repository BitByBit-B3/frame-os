import React from "react";
import { AbsoluteFill, Sequence } from "remotion";
import {
  Capabilities,
  ColdOpen,
  DemoMontage,
  HomeScreen,
  PoweredBy,
  WordmarkOutro,
} from "../beats";
import { AudioTrack } from "../audioTrack";
import type { HeroVideoProps } from "../schema";

export const HeroVideo: React.FC<HeroVideoProps> = ({ tagline, wordmark }) => {
  return (
    <AbsoluteFill style={{ background: "#06070b" }}>
      <Sequence from={0} durationInFrames={130} layout="none">
        <ColdOpen />
      </Sequence>
      <Sequence from={130} durationInFrames={130} layout="none">
        <HomeScreen />
      </Sequence>
      <Sequence from={260} durationInFrames={270} layout="none">
        <DemoMontage />
      </Sequence>
      <Sequence from={530} durationInFrames={110} layout="none">
        <Capabilities />
      </Sequence>
      <Sequence from={640} durationInFrames={100} layout="none">
        <PoweredBy />
      </Sequence>
      <Sequence from={740} durationInFrames={160} layout="none">
        <WordmarkOutro wordmark={wordmark} tagline={tagline} />
      </Sequence>
      <AudioTrack />
    </AbsoluteFill>
  );
};
