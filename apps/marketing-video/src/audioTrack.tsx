import React from "react";
import { Audio, Sequence, staticFile } from "remotion";
import { SFX } from "@frameos/sfx";

export const AudioTrack: React.FC = () => {
  return (
    <>
      <Audio src={staticFile(SFX.scoreBed)} volume={0.6} />
      <Sequence from={840} durationInFrames={60}>
        <Audio src={staticFile(SFX.voTagline)} volume={1} />
      </Sequence>
    </>
  );
};
