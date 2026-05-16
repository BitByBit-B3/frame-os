import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import type { Caption, ImageStill, Timeline } from "@/types/timeline";

export type LLMProvider = "gemini" | "local";

export interface Project {
  id: string;
  name: string;
  createdAt: number;
}

export type PipelineState = "idle" | "running" | "ok" | "failed";

export type AssetKind = "video" | "image" | "audio";

export interface Asset {
  id: string;
  filename: string;
  sizeBytes: number;
  signedUrl: string;
  geminiFileName: string | null;
  durationSeconds: number | null;
  contentType: string;
  kind: AssetKind;
  status: "uploading" | "processing" | "ready" | "failed";
  pipeline: {
    upload: PipelineState;
    transcript: PipelineState;
    frames: PipelineState;
    timeline: PipelineState;
  };
  cachedTimeline?: Timeline | null;
}

interface EditorStore {
  provider: LLMProvider;
  setProvider: (provider: LLMProvider) => void;

  project: Project | null;
  assets: Asset[];
  activeAssetId: string | null;
  timeline: Timeline | null;
  playhead: number;
  isPlaying: boolean;
  selectedClipId: string | null;
  isAutoEditing: boolean;
  isExporting: boolean;
  lastExportUrl: string | null;

  setProject: (project: Project | null) => void;
  addAsset: (asset: Asset) => void;
  updateAsset: (id: string, patch: Partial<Asset>) => void;
  removeAsset: (id: string) => void;
  setActiveAsset: (id: string | null) => void;
  setTimeline: (timeline: Timeline | null) => void;
  setPlayhead: (seconds: number) => void;
  setPlaying: (playing: boolean) => void;
  selectClip: (id: string | null) => void;
  setAutoEditing: (v: boolean) => void;
  setExporting: (v: boolean) => void;
  setLastExportUrl: (url: string | null) => void;
  trimClip: (clipId: string, inSeconds: number, outSeconds: number) => void;
  deleteClip: (clipId: string) => void;
  addCaption: (caption: Caption) => void;
  addImageStill: (still: ImageStill) => void;
  reset: () => void;
}

const sessionInitial = {
  project: null,
  assets: [],
  activeAssetId: null,
  timeline: null,
  playhead: 0,
  isPlaying: false,
  selectedClipId: null,
  isAutoEditing: false,
  isExporting: false,
  lastExportUrl: null,
};

export const useEditorStore = create<EditorStore>()(
  persist(
    (set) => ({
      provider: "gemini",
      setProvider: (provider) => set({ provider }),

      ...sessionInitial,

      setProject: (project) => set({ project }),
      addAsset: (asset) => set((s) => ({ assets: [...s.assets, asset] })),
      updateAsset: (id, patch) =>
        set((s) => ({
          assets: s.assets.map((a) => (a.id === id ? { ...a, ...patch } : a)),
        })),
      removeAsset: (id) =>
        set((s) => ({
          assets: s.assets.filter((a) => a.id !== id),
          activeAssetId: s.activeAssetId === id ? null : s.activeAssetId,
        })),
      setActiveAsset: (id) => set({ activeAssetId: id }),
      setTimeline: (timeline) => set({ timeline }),
      setPlayhead: (seconds) => set({ playhead: seconds }),
      setPlaying: (playing) => set({ isPlaying: playing }),
      selectClip: (id) => set({ selectedClipId: id }),
      setAutoEditing: (v) => set({ isAutoEditing: v }),
      setExporting: (v) => set({ isExporting: v }),
      setLastExportUrl: (url) => set({ lastExportUrl: url }),
      trimClip: (clipId, inSeconds, outSeconds) =>
        set((s) => {
          if (!s.timeline) return s;
          return {
            timeline: {
              ...s.timeline,
              tracks: s.timeline.tracks.map((t) => ({
                ...t,
                clips: t.clips?.map((c) =>
                  c.id === clipId ? { ...c, in: inSeconds, out: outSeconds } : c,
                ),
              })),
            },
          };
        }),
      deleteClip: (clipId) =>
        set((s) => {
          if (!s.timeline) return s;
          return {
            timeline: {
              ...s.timeline,
              tracks: s.timeline.tracks.map((t) => ({
                ...t,
                clips: t.clips?.filter((c) => c.id !== clipId),
              })),
            },
            selectedClipId: s.selectedClipId === clipId ? null : s.selectedClipId,
          };
        }),
      addCaption: (caption) =>
        set((s) => {
          if (!s.timeline) return s;
          const tracks = s.timeline.tracks.map((t) =>
            t.kind === "captions"
              ? { ...t, captions: [...(t.captions ?? []), caption] }
              : t,
          );
          const hasCaptionsTrack = tracks.some((t) => t.kind === "captions");
          if (!hasCaptionsTrack) {
            tracks.push({ kind: "captions", captions: [caption] });
          }
          return { timeline: { ...s.timeline, tracks } };
        }),
      addImageStill: (still) =>
        set((s) => {
          if (!s.timeline) return s;
          const tracks = s.timeline.tracks.map((t) =>
            t.kind === "image"
              ? { ...t, image_stills: [...(t.image_stills ?? []), still] }
              : t,
          );
          const hasImageTrack = tracks.some((t) => t.kind === "image");
          if (!hasImageTrack) {
            tracks.push({ kind: "image", image_stills: [still] });
          }
          return { timeline: { ...s.timeline, tracks } };
        }),
      reset: () => set(sessionInitial),
    }),
    {
      name: "frameos-editor",
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({ provider: state.provider }),
    },
  ),
);
