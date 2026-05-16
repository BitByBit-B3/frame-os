import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import type { Timeline } from "@/types/timeline";

export type LLMProvider = "gemini" | "local";

export interface Project {
  id: string;
  name: string;
  createdAt: number;
}

export interface Asset {
  id: string;
  filename: string;
  durationSeconds?: number;
  thumbnailUrl?: string;
  geminiFileUri?: string;
  status: "uploading" | "analyzing" | "ready" | "failed";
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

  setProject: (project: Project | null) => void;
  addAsset: (asset: Asset) => void;
  updateAsset: (id: string, patch: Partial<Asset>) => void;
  setActiveAsset: (id: string | null) => void;
  setTimeline: (timeline: Timeline | null) => void;
  setPlayhead: (seconds: number) => void;
  setPlaying: (playing: boolean) => void;
  selectClip: (id: string | null) => void;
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
      setActiveAsset: (id) => set({ activeAssetId: id }),
      setTimeline: (timeline) => set({ timeline }),
      setPlayhead: (seconds) => set({ playhead: seconds }),
      setPlaying: (playing) => set({ isPlaying: playing }),
      selectClip: (id) => set({ selectedClipId: id }),
      reset: () => set(sessionInitial),
    }),
    {
      name: "frameos-editor",
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({ provider: state.provider }),
    },
  ),
);
