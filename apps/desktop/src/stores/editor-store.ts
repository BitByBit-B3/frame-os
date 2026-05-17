import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import type {
  Caption,
  Clip,
  ClipColor,
  ImageStill,
  LutName,
  Timeline,
  TimelineMarker,
  TrackKind,
  TransitionKind,
} from "@/types/timeline";
import { DEFAULT_CLIP_COLOR } from "@/types/timeline";
import type { ToolCallLog } from "@/lib/chat-tools";
import type { CrewRoleName } from "@/types/crew";

export type AutoTool =
  | "find-hook"
  | "remove-sil"
  | "auto-reframe"
  | "chapter"
  | "auto-edit";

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

export interface ChatAgentCard {
  id: string;
  role: CrewRoleName;
  label: string;
  goal: string;
  thinking: string;
  summary?: string;
  toolCalls: ToolCallLog[];
  done: boolean;
}

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  text: string;
  provider?: string;
  toolCalls?: ToolCallLog[];
  agentCards?: ChatAgentCard[];
  crewSummary?: string;
  refs?: PinnedRef[];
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
  localPath?: string;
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

  chatMessagesByProject: Record<string, ChatMessage[]>;
  getChatMessages: (projectId: string | null) => ChatMessage[];
  setChatMessages: (projectId: string, messages: ChatMessage[]) => void;
  appendChatMessages: (projectId: string, messages: ChatMessage[]) => void;
  clearChatMessages: (projectId: string) => void;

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
  selectedClipIds: string[];
  inPoint: number | null;
  outPoint: number | null;
  isAutoEditing: boolean;
  isExporting: boolean;
  lastExportUrl: string | null;
  trackHidden: Record<string, boolean>;
  trackMuted: Record<string, boolean>;
  trackSoloed: Record<string, boolean>;
  trackLocked: Record<string, boolean>;
  timelineTool: "select" | "razor" | "ripple" | "slip" | "type";
  timelineSnap: boolean;
  timelineLinked: boolean;
  history: { past: Timeline[]; future: Timeline[] };
  monitorView: "split" | "source" | "program" | "effects" | "scopes";

  addAsset: (asset: Asset) => void;
  updateAsset: (id: string, patch: Partial<Asset>) => void;
  removeAsset: (id: string) => void;
  setActiveAsset: (id: string | null) => void;
  setTimeline: (timeline: Timeline | null) => void;
  setPlayhead: (seconds: number) => void;
  setPlaying: (playing: boolean) => void;
  selectClip: (id: string | null) => void;
  selectClips: (ids: string[]) => void;
  addToSelection: (id: string) => void;
  clearSelection: () => void;
  setInPoint: (seconds: number | null) => void;
  setOutPoint: (seconds: number | null) => void;
  clearInOut: () => void;
  setAutoEditing: (v: boolean) => void;
  setExporting: (v: boolean) => void;
  setLastExportUrl: (url: string | null) => void;
  toggleTrackHidden: (trackId: string) => void;
  toggleTrackMuted: (trackId: string) => void;
  toggleTrackSoloed: (trackId: string) => void;
  toggleTrackLocked: (trackId: string) => void;
  setTimelineTool: (tool: "select" | "razor" | "ripple" | "slip" | "type") => void;
  setTimelineSnap: (snap: boolean) => void;
  setTimelineLinked: (linked: boolean) => void;
  addMarkerAtPlayhead: () => void;
  undo: () => void;
  redo: () => void;
  setMonitorView: (view: "split" | "source" | "program" | "effects" | "scopes") => void;
  setTimelineFromServer: (timeline: Timeline | null) => void;
  addCaptionAtPlayhead: (text?: string) => void;
  trimClip: (clipId: string, inSeconds: number, outSeconds: number) => void;
  deleteClip: (clipId: string) => void;
  deleteClipKeepGap: (clipId: string) => void;
  updateClipStart: (clipId: string, start: number) => void;
  beginDragSnapshot: () => void;
  endDragSnapshot: () => void;
  splitClipAtPlayhead: (clipId: string) => void;
  rippleDeleteClip: (clipId: string) => void;
  addCaption: (caption: Caption) => void;
  moveCaption: (captionIndex: number, newStart: number, newEnd: number) => void;
  updateCaptionText: (captionIndex: number, text: string) => void;
  setCaptionStyle: (captionIndex: number, style: Caption["style"]) => void;
  applyStyleToAll: (style: Caption["style"]) => void;
  addImageStill: (still: ImageStill) => void;
  addClip: (clip: Clip, trackIndex?: number) => void;
  addTrack: (kind: TrackKind) => void;
  removeTrack: (trackIndex: number) => void;
  updateClipTransform: (clipId: string, patch: Partial<Clip["transform"]>) => void;
  updateClipProperties: (
    clipId: string,
    patch: { volume?: number; opacity?: number; speed?: number },
  ) => void;
  setClipTransition: (
    clipId: string,
    edge: "in" | "out",
    kind: TransitionKind,
  ) => void;
  updateClipColor: (clipId: string, patch: Partial<ClipColor>) => void;
  applyColorPatchToAllClips: (patch: Partial<ClipColor>) => void;
  resetClipColor: (clipId: string) => void;
  resetAllClipsColor: () => void;
  applyLutToAllClips: (lut: LutName) => void;
  applyLutToClip: (clipId: string, lut: LutName) => void;

  autoBusy: AutoTool | null;
  setAutoBusy: (tool: AutoTool | null) => void;
  setMarkers: (markers: TimelineMarker[]) => void;
  appendMarkers: (markers: TimelineMarker[]) => void;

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
  selectedClipIds: [] as string[],
  inPoint: null,
  outPoint: null,
  isAutoEditing: false,
  isExporting: false,
  lastExportUrl: null,
  trackHidden: {} as Record<string, boolean>,
  trackMuted: {} as Record<string, boolean>,
  trackSoloed: {} as Record<string, boolean>,
  trackLocked: {} as Record<string, boolean>,
  timelineTool: "select" as "select" | "razor" | "ripple" | "slip" | "type",
  timelineSnap: true,
  timelineLinked: false,
  history: { past: [] as Timeline[], future: [] as Timeline[] },
  monitorView: "program" as "split" | "source" | "program" | "effects" | "scopes",
};

const HISTORY_LIMIT = 50;
function pushPast(past: Timeline[], snap: Timeline | null): Timeline[] {
  if (!snap) return past;
  const next = [...past, snap];
  if (next.length > HISTORY_LIMIT) next.splice(0, next.length - HISTORY_LIMIT);
  return next;
}

function recomputeDuration(tl: Timeline): Timeline {
  let max = 0;
  for (const t of tl.tracks) {
    for (const c of t.clips ?? []) {
      const end = c.start + Math.max(0, c.out - c.in);
      if (end > max) max = end;
    }
    for (const cap of t.captions ?? []) {
      if (cap.end > max) max = cap.end;
    }
    for (const slot of t.broll ?? []) {
      const end = slot.start + slot.duration;
      if (end > max) max = end;
    }
    for (const still of t.image_stills ?? []) {
      const end = still.start + still.duration;
      if (end > max) max = end;
    }
  }
  return { ...tl, duration: max };
}

export const useEditorStore = create<EditorStore>()(
  persist(
    (set, get) => ({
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

      chatMessagesByProject: {},
      getChatMessages: (projectId) => {
        if (!projectId) return [];
        return get().chatMessagesByProject[projectId] ?? [];
      },
      setChatMessages: (projectId, messages) =>
        set((s) => ({
          chatMessagesByProject: {
            ...s.chatMessagesByProject,
            [projectId]: messages,
          },
        })),
      appendChatMessages: (projectId, messages) =>
        set((s) => ({
          chatMessagesByProject: {
            ...s.chatMessagesByProject,
            [projectId]: [
              ...(s.chatMessagesByProject[projectId] ?? []),
              ...messages,
            ],
          },
        })),
      clearChatMessages: (projectId) =>
        set((s) => {
          const next = { ...s.chatMessagesByProject };
          delete next[projectId];
          return { chatMessagesByProject: next };
        }),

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
      setTimeline: (timeline) =>
        set((s) => ({
          timeline,
          history: {
            past: pushPast(s.history.past, s.timeline),
            future: [],
          },
        })),
      setTimelineFromServer: (timeline) =>
        set({ timeline, history: { past: [], future: [] } }),
      undo: () =>
        set((s) => {
          if (s.history.past.length === 0) return s;
          const past = s.history.past.slice();
          const prev = past.pop()!;
          return {
            timeline: prev,
            history: {
              past,
              future: s.timeline ? [...s.history.future, s.timeline] : s.history.future,
            },
          };
        }),
      redo: () =>
        set((s) => {
          if (s.history.future.length === 0) return s;
          const future = s.history.future.slice();
          const next = future.pop()!;
          return {
            timeline: next,
            history: {
              past: s.timeline ? [...s.history.past, s.timeline] : s.history.past,
              future,
            },
          };
        }),
      setMonitorView: (monitorView) => set({ monitorView }),
      setPlayhead: (seconds) => set({ playhead: seconds }),
      setPlaying: (playing) => set({ isPlaying: playing }),
      selectClip: (id) =>
        set({ selectedClipId: id, selectedClipIds: id ? [id] : [] }),
      selectClips: (ids) =>
        set({ selectedClipIds: ids, selectedClipId: ids[0] ?? null }),
      addToSelection: (id) =>
        set((s) => {
          if (s.selectedClipIds.includes(id)) return s;
          const next = [...s.selectedClipIds, id];
          return { selectedClipIds: next, selectedClipId: next[0] ?? null };
        }),
      clearSelection: () => set({ selectedClipIds: [], selectedClipId: null }),
      setInPoint: (seconds) => set({ inPoint: seconds }),
      setOutPoint: (seconds) => set({ outPoint: seconds }),
      clearInOut: () => set({ inPoint: null, outPoint: null }),
      setAutoEditing: (v) => set({ isAutoEditing: v }),
      setExporting: (v) => set({ isExporting: v }),
      setLastExportUrl: (url) => set({ lastExportUrl: url }),
      toggleTrackHidden: (trackId) =>
        set((s) => ({
          trackHidden: { ...s.trackHidden, [trackId]: !s.trackHidden[trackId] },
        })),
      toggleTrackMuted: (trackId) =>
        set((s) => ({
          trackMuted: { ...s.trackMuted, [trackId]: !s.trackMuted[trackId] },
        })),
      toggleTrackSoloed: (trackId) =>
        set((s) => ({
          trackSoloed: { ...s.trackSoloed, [trackId]: !s.trackSoloed[trackId] },
        })),
      toggleTrackLocked: (trackId) =>
        set((s) => ({
          trackLocked: { ...s.trackLocked, [trackId]: !s.trackLocked[trackId] },
        })),
      setTimelineTool: (timelineTool) => set({ timelineTool }),
      setTimelineSnap: (timelineSnap) => set({ timelineSnap }),
      setTimelineLinked: (timelineLinked) => set({ timelineLinked }),
      addMarkerAtPlayhead: () =>
        set((s) => {
          if (!s.timeline) return s;
          const frame = Math.round(s.playhead * 30);
          const existing = s.timeline.metadata.markers ?? [];
          return {
            timeline: {
              ...s.timeline,
              metadata: {
                ...s.timeline.metadata,
                markers: [...existing, { frame, name: `M${existing.length + 1}` }],
              },
            },
            history: { past: pushPast(s.history.past, s.timeline), future: [] },
          };
        }),
      addCaptionAtPlayhead: (text) =>
        set((s) => {
          if (!s.timeline) return s;
          const ph = s.playhead;
          const dur = Math.min(2.5, Math.max(0.5, s.timeline.duration - ph));
          const caption: Caption = {
            start: ph,
            end: ph + dur,
            text: text ?? "new caption",
            style: "default",
          };
          const tracks = s.timeline.tracks.map((t) =>
            t.kind === "captions"
              ? { ...t, captions: [...(t.captions ?? []), caption] }
              : t,
          );
          if (!tracks.some((t) => t.kind === "captions")) {
            tracks.push({ kind: "captions", captions: [caption] });
          }
          return {
            timeline: { ...s.timeline, tracks },
            history: { past: pushPast(s.history.past, s.timeline), future: [] },
          };
        }),
      trimClip: (clipId, inSeconds, outSeconds) =>
        set((s) => {
          if (!s.timeline) return s;
          return {
            timeline: recomputeDuration({
              ...s.timeline,
              tracks: s.timeline.tracks.map((t) => ({
                ...t,
                clips: t.clips?.map((c) =>
                  c.id === clipId ? { ...c, in: inSeconds, out: outSeconds } : c,
                ),
              })),
            }),
            history: { past: pushPast(s.history.past, s.timeline), future: [] },
          };
        }),
      deleteClip: (clipId) =>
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
          const remaining = s.selectedClipIds.filter((sid) => sid !== clipId);
          return {
            timeline: recomputeDuration({ ...s.timeline, tracks }),
            selectedClipIds: remaining,
            selectedClipId: remaining[0] ?? null,
            history: { past: pushPast(s.history.past, s.timeline), future: [] },
          };
        }),
      deleteClipKeepGap: (clipId) =>
        set((s) => {
          if (!s.timeline) return s;
          const remaining = s.selectedClipIds.filter((sid) => sid !== clipId);
          return {
            timeline: recomputeDuration({
              ...s.timeline,
              tracks: s.timeline.tracks.map((t) => ({
                ...t,
                clips: t.clips?.filter((c) => c.id !== clipId),
              })),
            }),
            selectedClipIds: remaining,
            selectedClipId: remaining[0] ?? null,
            history: { past: pushPast(s.history.past, s.timeline), future: [] },
          };
        }),
      updateClipStart: (clipId, start) =>
        set((s) => {
          if (!s.timeline) return s;
          let trackIdx = -1;
          let target: Clip | null = null;
          for (let i = 0; i < s.timeline.tracks.length; i++) {
            const t = s.timeline.tracks[i];
            if (!t) continue;
            const found = t.clips?.find((c) => c.id === clipId);
            if (found) {
              trackIdx = i;
              target = found;
              break;
            }
          }
          if (!target || trackIdx < 0) return s;
          const dur = Math.max(0, target.out - target.in);
          let next = Math.max(0, start);
          const ownerTrack = s.timeline.tracks[trackIdx];
          const siblings = (ownerTrack?.clips ?? []).filter(
            (c) => c.id !== clipId,
          );
          for (let pass = 0; pass < 6; pass++) {
            const ns = next;
            const ne = next + dur;
            const hit = siblings.find(
              (o) => ns < o.start + (o.out - o.in) - 1e-6 && ne > o.start + 1e-6,
            );
            if (!hit) break;
            const oEnd = hit.start + (hit.out - hit.in);
            const dragMid = ns + dur / 2;
            const hitMid = (hit.start + oEnd) / 2;
            if (dragMid < hitMid) {
              next = Math.max(0, hit.start - dur);
            } else {
              next = oEnd;
            }
          }
          return {
            timeline: {
              ...s.timeline,
              tracks: s.timeline.tracks.map((t) => ({
                ...t,
                clips: t.clips?.map((c) =>
                  c.id === clipId ? { ...c, start: next } : c,
                ),
              })),
            },
          };
        }),
      beginDragSnapshot: () =>
        set((s) => ({
          history: { past: pushPast(s.history.past, s.timeline), future: [] },
        })),
      endDragSnapshot: () =>
        set((s) => {
          if (!s.timeline) return s;
          return { timeline: recomputeDuration(s.timeline) };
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
          return {
            timeline: recomputeDuration({ ...s.timeline, tracks }),
            history: { past: pushPast(s.history.past, s.timeline), future: [] },
          };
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
          const remaining = s.selectedClipIds.filter((sid) => sid !== clipId);
          return {
            timeline: { ...s.timeline, tracks },
            selectedClipIds: remaining,
            selectedClipId: remaining[0] ?? null,
            history: { past: pushPast(s.history.past, s.timeline), future: [] },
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
          return {
            timeline: { ...s.timeline, tracks },
            history: { past: pushPast(s.history.past, s.timeline), future: [] },
          };
        }),
      updateCaptionText: (captionIndex, text) =>
        set((s) => {
          if (!s.timeline) return s;
          let changed = false;
          const tracks = s.timeline.tracks.map((t) => {
            if (t.kind !== "captions" || !t.captions) return t;
            if (captionIndex < 0 || captionIndex >= t.captions.length) return t;
            const target = t.captions[captionIndex];
            if (!target) return t;
            if (target.text === text) return t;
            changed = true;
            const next = t.captions.slice();
            next[captionIndex] = { ...target, text };
            return { ...t, captions: next };
          });
          if (!changed) return s;
          return {
            timeline: { ...s.timeline, tracks },
            history: { past: pushPast(s.history.past, s.timeline), future: [] },
          };
        }),
      moveCaption: (captionIndex, newStart, newEnd) =>
        set((s) => {
          if (!s.timeline) return s;
          if (newEnd <= newStart) return s;
          let changed = false;
          const tracks = s.timeline.tracks.map((t) => {
            if (t.kind !== "captions" || !t.captions) return t;
            if (captionIndex < 0 || captionIndex >= t.captions.length) return t;
            const target = t.captions[captionIndex];
            if (!target) return t;
            const clampedStart = Math.max(0, newStart);
            const clampedEnd = Math.max(clampedStart + 0.05, newEnd);
            if (target.start === clampedStart && target.end === clampedEnd) return t;
            changed = true;
            const nextCaptions = t.captions.slice();
            nextCaptions[captionIndex] = {
              ...target,
              start: clampedStart,
              end: clampedEnd,
            };
            return { ...t, captions: nextCaptions };
          });
          if (!changed) return s;
          return {
            timeline: recomputeDuration({ ...s.timeline, tracks }),
            history: { past: pushPast(s.history.past, s.timeline), future: [] },
          };
        }),
      setCaptionStyle: (captionIndex, style) =>
        set((s) => {
          if (!s.timeline) return s;
          let changed = false;
          const tracks = s.timeline.tracks.map((t) => {
            if (t.kind !== "captions" || !t.captions) return t;
            if (captionIndex < 0 || captionIndex >= t.captions.length) return t;
            const target = t.captions[captionIndex];
            if (!target || target.style === style) return t;
            changed = true;
            const nextCaptions = t.captions.slice();
            nextCaptions[captionIndex] = { ...target, style };
            return { ...t, captions: nextCaptions };
          });
          if (!changed) return s;
          return {
            timeline: { ...s.timeline, tracks },
            history: { past: pushPast(s.history.past, s.timeline), future: [] },
          };
        }),
      applyStyleToAll: (style) =>
        set((s) => {
          if (!s.timeline) return s;
          let changed = false;
          const tracks = s.timeline.tracks.map((t) => {
            if (t.kind !== "captions" || !t.captions) return t;
            const nextCaptions = t.captions.map((c) => {
              if (c.style === style) return c;
              changed = true;
              return { ...c, style };
            });
            return { ...t, captions: nextCaptions };
          });
          if (!changed) return s;
          return {
            timeline: { ...s.timeline, tracks },
            history: { past: pushPast(s.history.past, s.timeline), future: [] },
          };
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
          return {
            timeline: { ...s.timeline, tracks },
            history: { past: pushPast(s.history.past, s.timeline), future: [] },
          };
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
          return {
            timeline: { ...s.timeline, tracks },
            history: { past: pushPast(s.history.past, s.timeline), future: [] },
          };
        }),
      addTrack: (kind) =>
        set((s) => {
          if (!s.timeline) return s;
          const newTrack =
            kind === "video"
              ? { kind, clips: [] as Clip[] }
              : kind === "audio"
                ? { kind, clips: [] as Clip[] }
                : kind === "captions"
                  ? { kind, captions: [] as Caption[] }
                  : kind === "music"
                    ? { kind, music: [] }
                    : kind === "broll"
                      ? { kind, broll: [] }
                      : { kind, image_stills: [] as ImageStill[] };
          return {
            timeline: {
              ...s.timeline,
              tracks: [...s.timeline.tracks, newTrack],
            },
            history: { past: pushPast(s.history.past, s.timeline), future: [] },
          };
        }),
      removeTrack: (trackIndex) =>
        set((s) => {
          if (!s.timeline) return s;
          if (s.timeline.tracks.length <= 1) return s;
          if (trackIndex < 0 || trackIndex >= s.timeline.tracks.length) return s;
          const tracks = s.timeline.tracks.slice();
          tracks.splice(trackIndex, 1);
          return {
            timeline: recomputeDuration({ ...s.timeline, tracks }),
            history: { past: pushPast(s.history.past, s.timeline), future: [] },
          };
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
            history: { past: pushPast(s.history.past, s.timeline), future: [] },
          };
        }),
      updateClipProperties: (clipId, patch) =>
        set((s) => {
          if (!s.timeline) return s;
          return {
            timeline: {
              ...s.timeline,
              tracks: s.timeline.tracks.map((t) => ({
                ...t,
                clips: t.clips?.map((c) =>
                  c.id === clipId ? { ...c, ...patch } : c,
                ),
              })),
            },
            history: { past: pushPast(s.history.past, s.timeline), future: [] },
          };
        }),
      setClipTransition: (clipId, edge, kind) =>
        set((s) => {
          if (!s.timeline) return s;
          const field = edge === "in" ? "transition_in" : "transition_out";
          return {
            timeline: {
              ...s.timeline,
              tracks: s.timeline.tracks.map((t) => ({
                ...t,
                clips: t.clips?.map((c) =>
                  c.id === clipId ? { ...c, [field]: kind } : c,
                ),
              })),
            },
            history: { past: pushPast(s.history.past, s.timeline), future: [] },
          };
        }),
      updateClipColor: (clipId, patch) =>
        set((s) => {
          if (!s.timeline) return s;
          return {
            timeline: {
              ...s.timeline,
              tracks: s.timeline.tracks.map((t) => ({
                ...t,
                clips: t.clips?.map((c) =>
                  c.id === clipId
                    ? {
                        ...c,
                        color: { ...DEFAULT_CLIP_COLOR, ...(c.color ?? {}), ...patch },
                      }
                    : c,
                ),
              })),
            },
            history: { past: pushPast(s.history.past, s.timeline), future: [] },
          };
        }),
      applyLutToClip: (clipId, lut) =>
        set((s) => {
          if (!s.timeline) return s;
          return {
            timeline: {
              ...s.timeline,
              tracks: s.timeline.tracks.map((t) => ({
                ...t,
                clips: t.clips?.map((c) =>
                  c.id === clipId
                    ? {
                        ...c,
                        color: { ...DEFAULT_CLIP_COLOR, ...(c.color ?? {}), lut },
                      }
                    : c,
                ),
              })),
            },
            history: { past: pushPast(s.history.past, s.timeline), future: [] },
          };
        }),
      applyColorPatchToAllClips: (patch) =>
        set((s) => {
          if (!s.timeline) return s;
          return {
            timeline: {
              ...s.timeline,
              tracks: s.timeline.tracks.map((t) => ({
                ...t,
                clips: t.clips?.map((c) => ({
                  ...c,
                  color: { ...DEFAULT_CLIP_COLOR, ...(c.color ?? {}), ...patch },
                })),
              })),
            },
            history: { past: pushPast(s.history.past, s.timeline), future: [] },
          };
        }),
      resetClipColor: (clipId) =>
        set((s) => {
          if (!s.timeline) return s;
          return {
            timeline: {
              ...s.timeline,
              tracks: s.timeline.tracks.map((t) => ({
                ...t,
                clips: t.clips?.map((c) =>
                  c.id === clipId ? { ...c, color: { ...DEFAULT_CLIP_COLOR } } : c,
                ),
              })),
            },
            history: { past: pushPast(s.history.past, s.timeline), future: [] },
          };
        }),
      resetAllClipsColor: () =>
        set((s) => {
          if (!s.timeline) return s;
          return {
            timeline: {
              ...s.timeline,
              tracks: s.timeline.tracks.map((t) => ({
                ...t,
                clips: t.clips?.map((c) => ({ ...c, color: { ...DEFAULT_CLIP_COLOR } })),
              })),
            },
            history: { past: pushPast(s.history.past, s.timeline), future: [] },
          };
        }),
      applyLutToAllClips: (lut) =>
        set((s) => {
          if (!s.timeline) return s;
          return {
            timeline: {
              ...s.timeline,
              tracks: s.timeline.tracks.map((t) => ({
                ...t,
                clips: t.clips?.map((c) => ({
                  ...c,
                  color: { ...DEFAULT_CLIP_COLOR, ...(c.color ?? {}), lut },
                })),
              })),
            },
            history: { past: pushPast(s.history.past, s.timeline), future: [] },
          };
        }),

      autoBusy: null,
      setAutoBusy: (autoBusy) => set({ autoBusy }),
      setMarkers: (markers) =>
        set((s) => {
          if (!s.timeline) return s;
          return {
            timeline: {
              ...s.timeline,
              metadata: { ...s.timeline.metadata, markers },
            },
            history: { past: pushPast(s.history.past, s.timeline), future: [] },
          };
        }),
      appendMarkers: (markers) =>
        set((s) => {
          if (!s.timeline) return s;
          const existing = s.timeline.metadata.markers ?? [];
          return {
            timeline: {
              ...s.timeline,
              metadata: {
                ...s.timeline.metadata,
                markers: [...existing, ...markers],
              },
            },
            history: { past: pushPast(s.history.past, s.timeline), future: [] },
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
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({
        projects: state.projects,
        activeProjectId: state.activeProjectId,
        trackHidden: state.trackHidden,
        trackMuted: state.trackMuted,
        trackSoloed: state.trackSoloed,
        trackLocked: state.trackLocked,
        chatMessagesByProject: state.chatMessagesByProject,
      }),
    },
  ),
);
