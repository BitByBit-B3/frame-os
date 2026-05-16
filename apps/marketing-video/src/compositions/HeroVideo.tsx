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
      <Sequence from={0} durationInFrames={75} layout="none">
        <ColdOpen />
      </Sequence>
      <Sequence from={75} durationInFrames={150} layout="none">
        <HomeScreen />
      </Sequence>
      <Sequence from={225} durationInFrames={300} layout="none">
        <DemoMontage />
      </Sequence>
      <Sequence from={525} durationInFrames={120} layout="none">
        <Capabilities />
      </Sequence>
      <Sequence from={645} durationInFrames={105} layout="none">
        <PoweredBy />
      </Sequence>
      <Sequence from={750} durationInFrames={150} layout="none">
        <WordmarkOutro wordmark={wordmark} tagline={tagline} />
      </Sequence>
      <AudioTrack />
    </AbsoluteFill>
  );
};
