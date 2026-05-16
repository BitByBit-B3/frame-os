export interface ClipTransform {
  crop?: "9:16" | "1:1" | "16:9";
  zoom?: number;
  track_face?: boolean;
}

export interface Clip {
  id: string;
  source: string;
  in: number;
  out: number;
  start: number;
  transform: ClipTransform;
}

export interface Caption {
  text: string;
  start: number;
  end: number;
  style: "default" | "highlight" | "viral";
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
