import { z } from "zod";

export const HeroVideoSchema = z.object({
  tagline: z
    .string()
    .default("the operating system for ai native video editing."),
  wordmark: z.string().default("FrameOS"),
  painCaption: z.string().default("47 clips. 6 hours in."),
  triggerCommand: z.string().default("/auto-edit"),
});

export type HeroVideoProps = z.infer<typeof HeroVideoSchema>;
