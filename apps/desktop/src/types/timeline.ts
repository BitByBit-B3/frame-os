export interface ClipTransform {
  crop?: "9:16" | "1:1" | "16:9";
  zoom?: number;
  track_face?: boolean;
  x?: number;
  y?: number;
  rotation?: number;
  opacity?: number;
}

export type TransitionKind =
  | "cut"
  | "dissolve"
  | "dip-to-black"
  | "push"
  | "wipe";

export type LutName =
  | "neutral"
  | "teal-orange"
  | "mono"
  | "warm"
  | "cool"
  | "high-contrast";

export interface ColorBalance {
  x: number;
  y: number;
}

export interface ClipColor {
  lut?: LutName;
  lift: number;
  gamma: number;
  gain: number;
  liftBalance: ColorBalance;
  gammaBalance: ColorBalance;
  gainBalance: ColorBalance;
  exposure: number;
  contrast: number;
  highlights: number;
  shadows: number;
  saturation: number;
  vibrance: number;
  temp: number;
  tint: number;
}

export const DEFAULT_CLIP_COLOR: ClipColor = {
  lut: "neutral",
  lift: 1,
  gamma: 1,
  gain: 1,
  liftBalance: { x: 0, y: 0 },
  gammaBalance: { x: 0, y: 0 },
  gainBalance: { x: 0, y: 0 },
  exposure: 0,
  contrast: 0,
  highlights: 0,
  shadows: 0,
  saturation: 0,
  vibrance: 0,
  temp: 0,
  tint: 0,
};

export interface Clip {
  id: string;
  source: string;
  in: number;
  out: number;
  start: number;
  transform: ClipTransform;
  transition_in?: TransitionKind;
  transition_out?: TransitionKind;
  color?: ClipColor;
  volume?: number;
  opacity?: number;
  speed?: number;
}

export interface Caption {
  text: string;
  start: number;
  end: number;
  style: "default" | "highlight" | "viral" | "bg";
}

export interface BRollSlot {
  id: string;
  start: number;
  duration: number;
  source?: string;
  keyword?: string;
  status: "pending" | "fetching" | "generating" | "ready" | "failed";
}

export interface MusicSlot {
  mood: string;
  start: number;
  duration?: number;
  source?: string;
  status: "pending" | "generating" | "ready" | "failed";
}

export interface ImageStill {
  id: string;
  source: string;
  start: number;
  duration: number;
  transform?: ClipTransform;
}

export type TrackKind = "video" | "audio" | "captions" | "broll" | "music" | "image";

export interface Track {
  kind: TrackKind;
  clips?: Clip[];
  captions?: Caption[];
  broll?: BRollSlot[];
  music?: MusicSlot[];
  image_stills?: ImageStill[];
}

export interface TimelineMarker {
  frame: number;
  name: string;
  color?: "blue" | "green" | "yellow" | "purple" | "red";
}

export interface TimelineMetadata {
  gemini_plan_id?: string;
  virality_score?: number;
  target_aspect: string;
  target_duration?: number;
  retention?: number[];
  heatmap?: number[];
  markers?: TimelineMarker[];
}

export interface Timeline {
  duration: number;
  tracks: Track[];
  metadata: TimelineMetadata;
}
