import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import type { Caption, Clip, ImageStill, Timeline } from "@/types/timeline";

export type LLMProvider = "gemini" | "local";

export type AppView =
  | "splash"
  | "wizard"
  | "editor"
  | "thumbnail-studio"
  | "broll-studio";

export type WorkspaceMode = "edit" | "color" | "captions" | "audio" | "deliver";

export interface PinnedRef {
  id: string;
  kind: "clip" | "frame";
  label: string;
  range: string;
  palette?: number;
}

export interface Project {
  id: string;
  name: string;
  createdAt: number;
  updatedAt?: number;
  targetAspect: string;
  durationSeconds?: number | null;
  assetCount?: number;
}

export type PipelineState = "idle" | "running" | "ok" | "failed";

export type AssetKind = "video" | "image" | "audio";

export type AssetOrigin = "upload" | "generated";

export type GeneratedSource = "imagen" | "veo" | "lyria";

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
  origin?: AssetOrigin;
  generatedBy?: GeneratedSource;
  cachedTimeline?: Timeline | null;
}

export type RenderStatus = "rendering" | "done" | "failed";

export interface RenderJob {
  id: string;
  name: string;
  status: RenderStatus;
  pct?: number;
  sizeBytes?: number;
  signedUrl?: string;
  error?: string;
  startedAt: number;
  finishedAt?: number;
}

export type RecentActionIcon =
  | "scissors"
  | "marker"
  | "sparkles"
  | "download"
  | "trash"
  | "undo"
  | "redo"
  | "chat";

export interface RecentAction {
  id: string;
  label: string;
  icon: RecentActionIcon;
  shortcut?: string;
  at: number;
}

interface EditorStore {
  provider: LLMProvider;
  setProvider: (provider: LLMProvider) => void;

  currentView: AppView;
  workspace: WorkspaceMode;
  setCurrentView: (view: AppView) => void;
  setWorkspace: (workspace: WorkspaceMode) => void;

  pinnedRefs: PinnedRef[];
  pinRef: (ref: PinnedRef) => void;
  unpinRef: (id: string) => void;
  clearPinned: () => void;

  commandPaletteOpen: boolean;
  openCommandPalette: () => void;
  closeCommandPalette: () => void;
  toggleCommandPalette: () => void;

  aiToolsOpen: boolean;
  toggleAITools: () => void;

  projects: Project[];
  activeProjectId: string | null;
  addProject: (project: Project) => void;
  setActiveProject: (id: string | null) => void;
  updateProject: (id: string, patch: Partial<Project>) => void;
  removeProject: (id: string) => void;
  setProjects: (projects: Project[]) => void;

  project: Project | null;
  setProject: (project: Project | null) => void;

  assets: Asset[];
  activeAssetId: string | null;
  timeline: Timeline | null;
  playhead: number;
  isPlaying: boolean;
  selectedClipId: string | null;
  inPoint: number | null;
  outPoint: number | null;
  isAutoEditing: boolean;
  isExporting: boolean;
  lastExportUrl: string | null;

  addAsset: (asset: Asset) => void;
  updateAsset: (id: string, patch: Partial<Asset>) => void;
  removeAsset: (id: string) => void;
  setActiveAsset: (id: string | null) => void;
  setTimeline: (timeline: Timeline | null) => void;
  setPlayhead: (seconds: number) => void;
  setPlaying: (playing: boolean) => void;
  selectClip: (id: string | null) => void;
  setInPoint: (seconds: number | null) => void;
  setOutPoint: (seconds: number | null) => void;
  clearInOut: () => void;
  setAutoEditing: (v: boolean) => void;
  setExporting: (v: boolean) => void;
  setLastExportUrl: (url: string | null) => void;
  trimClip: (clipId: string, inSeconds: number, outSeconds: number) => void;
  deleteClip: (clipId: string) => void;
  splitClipAtPlayhead: (clipId: string) => void;
  rippleDeleteClip: (clipId: string) => void;
  addCaption: (caption: Caption) => void;
  addImageStill: (still: ImageStill) => void;
  addClip: (clip: Clip, trackIndex?: number) => void;
  updateClipTransform: (clipId: string, patch: Partial<Clip["transform"]>) => void;

  renderJobs: RenderJob[];
  addRenderJob: (job: RenderJob) => void;
  updateRenderJob: (id: string, patch: Partial<RenderJob>) => void;
  clearRenderJobs: () => void;

  recentActions: RecentAction[];
  pushRecentAction: (action: Omit<RecentAction, "at">) => void;
  clearRecentActions: () => void;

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
  inPoint: null,
  outPoint: null,
  isAutoEditing: false,
  isExporting: false,
  lastExportUrl: null,
};

export const useEditorStore = create<EditorStore>()(
  persist(
    (set) => ({
      provider: "local",
      setProvider: (provider) => set({ provider }),

      currentView: "splash",
      workspace: "edit",
      setCurrentView: (currentView) => set({ currentView }),
      setWorkspace: (workspace) => set({ workspace }),

      pinnedRefs: [],
      pinRef: (ref) =>
        set((s) =>
          s.pinnedRefs.some((p) => p.id === ref.id)
            ? s
            : { pinnedRefs: [...s.pinnedRefs, ref] },
        ),
      unpinRef: (id) =>
        set((s) => ({ pinnedRefs: s.pinnedRefs.filter((p) => p.id !== id) })),
      clearPinned: () => set({ pinnedRefs: [] }),

      commandPaletteOpen: false,
      openCommandPalette: () => set({ commandPaletteOpen: true }),
      closeCommandPalette: () => set({ commandPaletteOpen: false }),
      toggleCommandPalette: () =>
        set((s) => ({ commandPaletteOpen: !s.commandPaletteOpen })),

      aiToolsOpen: false,
      toggleAITools: () => set((s) => ({ aiToolsOpen: !s.aiToolsOpen })),

      projects: [],
      activeProjectId: null,
      addProject: (project) =>
        set((s) => ({
          projects: s.projects.some((p) => p.id === project.id)
            ? s.projects.map((p) => (p.id === project.id ? project : p))
            : [project, ...s.projects],
        })),
      setActiveProject: (id) =>
        set((s) => ({
          activeProjectId: id,
          project: id ? (s.projects.find((p) => p.id === id) ?? s.project) : null,
        })),
      updateProject: (id, patch) =>
        set((s) => ({
          projects: s.projects.map((p) => (p.id === id ? { ...p, ...patch } : p)),
          project: s.project && s.project.id === id ? { ...s.project, ...patch } : s.project,
        })),
      removeProject: (id) =>
        set((s) => ({
          projects: s.projects.filter((p) => p.id !== id),
          activeProjectId: s.activeProjectId === id ? null : s.activeProjectId,
          project: s.project && s.project.id === id ? null : s.project,
        })),
      setProjects: (projects) => set({ projects }),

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
      setInPoint: (seconds) => set({ inPoint: seconds }),
      setOutPoint: (seconds) => set({ outPoint: seconds }),
      clearInOut: () => set({ inPoint: null, outPoint: null }),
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
      splitClipAtPlayhead: (clipId) =>
        set((s) => {
          if (!s.timeline) return s;
          const ph = s.playhead;
          let didSplit = false;
          const tracks = s.timeline.tracks.map((t) => {
            if (!t.clips) return t;
            const next: Clip[] = [];
            for (const c of t.clips) {
              const dur = c.out - c.in;
              const end = c.start + dur;
              if (c.id !== clipId || ph <= c.start || ph >= end) {
                next.push(c);
                continue;
              }
              const offset = ph - c.start;
              const splitSource = c.in + offset;
              next.push({ ...c, out: splitSource });
              next.push({
                ...c,
                id: `${c.id}-b-${Math.round(ph * 100)}`,
                in: splitSource,
                out: c.out,
                start: ph,
              });
              didSplit = true;
            }
            return { ...t, clips: next };
          });
          if (!didSplit) return s;
          return { timeline: { ...s.timeline, tracks } };
        }),
      rippleDeleteClip: (clipId) =>
        set((s) => {
          if (!s.timeline) return s;
          let removedDuration = 0;
          let removedStart = Infinity;
          const tracks = s.timeline.tracks.map((t) => {
            if (!t.clips) return t;
            const target = t.clips.find((c) => c.id === clipId);
            if (target) {
              removedDuration = Math.max(removedDuration, target.out - target.in);
              removedStart = Math.min(removedStart, target.start);
            }
            return {
              ...t,
              clips: t.clips
                .filter((c) => c.id !== clipId)
                .map((c) =>
                  removedDuration > 0 && c.start > removedStart
                    ? { ...c, start: Math.max(removedStart, c.start - removedDuration) }
                    : c,
                ),
            };
          });
          return {
            timeline: { ...s.timeline, tracks },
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
      addClip: (clip, trackIndex) =>
        set((s) => {
          if (!s.timeline) return s;
          const videoIndexes: number[] = [];
          s.timeline.tracks.forEach((t, i) => {
            if (t.kind === "video") videoIndexes.push(i);
          });
          const targetIdx =
            trackIndex != null && videoIndexes[trackIndex] != null
              ? videoIndexes[trackIndex]
              : videoIndexes[videoIndexes.length - 1];
          const tracks = s.timeline.tracks.slice();
          if (targetIdx == null) {
            tracks.push({ kind: "video", clips: [clip] });
          } else {
            const target = tracks[targetIdx];
            if (target) {
              tracks[targetIdx] = {
                ...target,
                clips: [...(target.clips ?? []), clip],
              };
            }
          }
          return { timeline: { ...s.timeline, tracks } };
        }),
      updateClipTransform: (clipId, patch) =>
        set((s) => {
          if (!s.timeline) return s;
          return {
            timeline: {
              ...s.timeline,
              tracks: s.timeline.tracks.map((t) => ({
                ...t,
                clips: t.clips?.map((c) =>
                  c.id === clipId
                    ? { ...c, transform: { ...c.transform, ...patch } }
                    : c,
                ),
              })),
            },
          };
        }),

      renderJobs: [],
      addRenderJob: (job) =>
        set((s) => ({ renderJobs: [job, ...s.renderJobs] })),
      updateRenderJob: (id, patch) =>
        set((s) => ({
          renderJobs: s.renderJobs.map((j) => (j.id === id ? { ...j, ...patch } : j)),
        })),
      clearRenderJobs: () => set({ renderJobs: [] }),

      recentActions: [],
      pushRecentAction: (action) =>
        set((s) => {
          const filtered = s.recentActions.filter((a) => a.id !== action.id);
          const next: RecentAction = { ...action, at: Date.now() };
          return { recentActions: [next, ...filtered].slice(0, 6) };
        }),
      clearRecentActions: () => set({ recentActions: [] }),

      reset: () => set(sessionInitial),
    }),
    {
      name: "frameos-editor",
      version: 1,
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({
        provider: state.provider,
        projects: state.projects,
        activeProjectId: state.activeProjectId,
      }),
      migrate: (persisted, version) => {
        if (version < 1 && persisted && typeof persisted === "object") {
          return { ...persisted, provider: "local" };
        }
        return persisted;
      },
    },
  ),
);
