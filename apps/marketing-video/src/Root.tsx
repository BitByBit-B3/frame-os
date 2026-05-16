import React from "react";
import { Composition } from "remotion";
import { z } from "zod";
import { PainScene } from "./scenes/01-PainScene";
import { TriggerScene } from "./scenes/02-TriggerScene";
import { MagicMontage } from "./scenes/03-MagicMontage";
import { Outro } from "./scenes/04-Outro";
import { HeroVideo } from "./compositions/HeroVideo";
import { HeroVideoSchema } from "./schema";

const PainSceneSchema = z.object({
  caption: z.string(),
});

const TriggerSceneSchema = z.object({
  command: z.string(),
});

const OutroSchema = z.object({
  wordmark: z.string(),
  tagline: z.string(),
});

const MagicMontageSchema = z.object({});

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition
        id="FrameOS-Hero-30s"
        component={HeroVideo}
        durationInFrames={900}
        fps={30}
        width={1920}
        height={1080}
        schema={HeroVideoSchema}
        defaultProps={{
          tagline: "the operating system for ai native video editing.",
          wordmark: "FrameOS",
          painCaption: "47 clips. 6 hours in.",
          triggerCommand: "/auto-edit",
        }}
      />

      <Composition
        id="Scene-pain"
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        component={PainScene as any}
        durationInFrames={240}
        fps={30}
        width={1920}
        height={1080}
        schema={PainSceneSchema}
        defaultProps={{ caption: "47 clips. 6 hours in." }}
      />
      <Composition
        id="Scene-trigger"
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        component={TriggerScene as any}
        durationInFrames={120}
        fps={30}
        width={1920}
        height={1080}
        schema={TriggerSceneSchema}
        defaultProps={{ command: "/auto-edit" }}
      />
      <Composition
        id="Scene-magic"
        component={MagicMontage}
        durationInFrames={420}
        fps={30}
        width={1920}
        height={1080}
        schema={MagicMontageSchema}
        defaultProps={{}}
      />
      <Composition
        id="Scene-outro"
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        component={Outro as any}
        durationInFrames={120}
        fps={30}
        width={1920}
        height={1080}
        schema={OutroSchema}
        defaultProps={{
          wordmark: "FrameOS",
          tagline: "the operating system for ai native video editing.",
        }}
      />
    </>
  );
};
