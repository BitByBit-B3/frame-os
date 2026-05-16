import React from "react";
import { AbsoluteFill, Sequence } from "remotion";
import { PainScene } from "../scenes/01-PainScene";
import { TriggerScene } from "../scenes/02-TriggerScene";
import { MagicMontage } from "../scenes/03-MagicMontage";
import { Outro } from "../scenes/04-Outro";
import { AudioTrack } from "../audioTrack";
import type { HeroVideoProps } from "../schema";

export const HeroVideo: React.FC<HeroVideoProps> = ({
  tagline,
  wordmark,
  painCaption,
  triggerCommand,
}) => {
  return (
    <AbsoluteFill>
      <Sequence from={0} durationInFrames={240} layout="none">
        <PainScene caption={painCaption} />
      </Sequence>
      <Sequence from={240} durationInFrames={120} layout="none">
        <TriggerScene command={triggerCommand} />
      </Sequence>
      <Sequence from={360} durationInFrames={420} layout="none">
        <MagicMontage />
      </Sequence>
      <Sequence from={780} durationInFrames={120} layout="none">
        <Outro wordmark={wordmark} tagline={tagline} />
      </Sequence>
      <AudioTrack />
    </AbsoluteFill>
  );
};
