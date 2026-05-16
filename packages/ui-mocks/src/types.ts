export interface Clip {
  id: string;
  startMs: number;
  durationMs: number;
  label?: string;
  thumbnailHue?: number;
}

export interface Message {
  id: string;
  role: "user" | "assistant";
  body: string;
}

export interface CaptionBlock {
  id: string;
  startMs: number;
  durationMs: number;
  text: string;
  highlighted?: boolean;
}
