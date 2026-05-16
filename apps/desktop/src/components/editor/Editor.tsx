import { useEffect, useRef, useState } from "react";
import {
  CircleAlert,
  X,
  Film,
  Settings,
  MoreHorizontal,
  Play,
  Image as ImageIcon,
  Layers,
  MessageSquare,
  History,
  Sparkles,
  Zap,
} from "lucide-react";
import { AssetBrowser } from "./AssetBrowser";
import { ChatPanel } from "./ChatPanel";
import { Inspector } from "./Inspector";
import { Preview } from "./Preview";
import { ProgramMonitor } from "./ProgramMonitor";
import { SourceMonitor } from "./SourceMonitor";
import { Transport } from "./Transport";
import { Timeline } from "./Timeline";
import { TopBar } from "@/components/TopBar";
import { StatusBar } from "./StatusBar";
import { AudioMode } from "@/components/workspaces/AudioMode";
import { CaptionsMode } from "@/components/workspaces/CaptionsMode";
import { ColorMode } from "@/components/workspaces/ColorMode";
import { DeliverMode } from "@/components/workspaces/DeliverMode";
import { apiClient, type ExportResponse, type HealthStatus } from "@/lib/api";
import { useEditorStore } from "@/stores/editor-store";
import { fmtTC } from "@/lib/time";
import { cn } from "@/lib/utils";
import type { Clip } from "@/types/timeline";

const clipClipboard: { clips: Clip[] } = { clips: [] };

export function Editor() {
  const [health, setHealth] = useState<HealthStatus | null>(null);
  const [healthError, setHealthError] = useState<string | null>(null);
  const [exportError, setExportError] = useState<string | null>(null);
  const [rightTab, setRightTab] = useState<"chat" | "inspector" | "effects">("chat");
  const [historyOpen, setHistoryOpen] = useState(false);
  const activeAssetId = useEditorStore((s) => s.activeAssetId);
  const timeline = useEditorStore((s) => s.timeline);
  const workspace = useEditorStore((s) => s.workspace);
  const isExporting = useEditorStore((s) => s.isExporting);
  const setExporting = useEditorStore((s) => s.setExporting);
  const setLastExportUrl = useEditorStore((s) => s.setLastExportUrl);
  const pinnedRefs = useEditorStore((s) => s.pinnedRefs);
  const project = useEditorStore((s) => s.project);
  const activeProjectId = useEditorStore((s) => s.activeProjectId);

  const saveTimerRef = useRef<number | null>(null);
  useEffect(() => {
    if (!activeProjectId || !timeline) return;
    if (saveTimerRef.current) window.clearTimeout(saveTimerRef.current);
    saveTimerRef.current = window.setTimeout(() => {
      void apiClient
        .saveProjectTimeline(activeProjectId, timeline)
        .catch(() => {});
    }, 800);
    return () => {
      if (saveTimerRef.current) window.clearTimeout(saveTimerRef.current);
    };
  }, [activeProjectId, timeline]);

  useEffect(() => {
    apiClient
      .health()
      .then(setHealth)
      .catch((err: unknown) => {
        setHealthError(err instanceof Error ? err.message : String(err));
      });
  }, []);

  useEffect(() => {
    const isEditable = (el: EventTarget | null): boolean => {
      if (!(el instanceof HTMLElement)) return false;
      const tag = el.tagName;
      return (
        tag === "INPUT" ||
        tag === "TEXTAREA" ||
        tag === "SELECT" ||
        el.isContentEditable
      );
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (isEditable(e.target)) return;
      const s = useEditorStore.getState();
      const dur = s.timeline?.duration ?? 0;
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        const tracks = s.timeline?.tracks ?? [];
        for (const t of tracks) {
          for (const c of t.clips ?? []) {
            if (s.playhead > c.start && s.playhead < c.start + (c.out - c.in)) {
              s.splitClipAtPlayhead(c.id);
              return;
            }
          }
        }
        return;
      }
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "z") {
        e.preventDefault();
        if (e.shiftKey) {
          s.redo();
        } else {
          s.undo();
        }
        return;
      }
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "y") {
        e.preventDefault();
        s.redo();
        return;
      }
      if ((e.metaKey || e.ctrlKey) && (e.key === "=" || e.key === "+")) {
        e.preventDefault();
        window.dispatchEvent(new CustomEvent("frameos:zoom", { detail: { delta: 0.25 } }));
        return;
      }
      if ((e.metaKey || e.ctrlKey) && e.key === "-") {
        e.preventDefault();
        window.dispatchEvent(new CustomEvent("frameos:zoom", { detail: { delta: -0.25 } }));
        return;
      }
      if ((e.metaKey || e.ctrlKey) && e.key === "0") {
        e.preventDefault();
        window.dispatchEvent(new CustomEvent("frameos:zoom", { detail: { absolute: 1 } }));
        return;
      }
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "a") {
        e.preventDefault();
        const videoTrack = s.timeline?.tracks.find((t) => t.kind === "video");
        const ids = (videoTrack?.clips ?? []).map((c) => c.id);
        s.selectClips(ids);
        return;
      }
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "c") {
        e.preventDefault();
        const ids = s.selectedClipIds.length > 0
          ? s.selectedClipIds
          : (s.selectedClipId ? [s.selectedClipId] : []);
        if (ids.length === 0) return;
        const all: Clip[] = [];
        for (const t of s.timeline?.tracks ?? []) {
          for (const c of t.clips ?? []) {
            if (ids.includes(c.id)) all.push(c);
          }
        }
        clipClipboard.clips = all.map((c) => ({ ...c }));
        return;
      }
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "v") {
        e.preventDefault();
        if (clipClipboard.clips.length === 0 || !s.timeline) return;
        const sorted = [...clipClipboard.clips].sort((a, b) => a.start - b.start);
        const baseStart = sorted[0]?.start ?? 0;
        const newIds: string[] = [];
        const stamp = Date.now();
        sorted.forEach((c, i) => {
          const offset = c.start - baseStart;
          const newId = `c-${stamp}-${i}`;
          newIds.push(newId);
          s.addClip({
            ...c,
            id: newId,
            start: s.playhead + offset,
          });
        });
        s.selectClips(newIds);
        return;
      }
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "d") {
        e.preventDefault();
        const ids = s.selectedClipIds.length > 0
          ? s.selectedClipIds
          : (s.selectedClipId ? [s.selectedClipId] : []);
        if (ids.length === 0 || !s.timeline) return;
        const selected: Clip[] = [];
        for (const t of s.timeline.tracks) {
          for (const c of t.clips ?? []) {
            if (ids.includes(c.id)) selected.push(c);
          }
        }
        if (selected.length === 0) return;
        const sorted = [...selected].sort((a, b) => a.start - b.start);
        const newIds: string[] = [];
        const stamp = Date.now();
        sorted.forEach((c, i) => {
          const dur = c.out - c.in;
          const newId = `c-${stamp}-${i}`;
          newIds.push(newId);
          s.addClip({
            ...c,
            id: newId,
            start: c.start + dur,
          });
        });
        s.selectClips(newIds);
        return;
      }
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (
        (e.key === "Backspace" || e.key === "Delete") &&
        (s.selectedClipIds.length > 0 || s.selectedClipId)
      ) {
        e.preventDefault();
        const targets =
          s.selectedClipIds.length > 0
            ? [...s.selectedClipIds]
            : s.selectedClipId
              ? [s.selectedClipId]
              : [];
        for (const id of targets) {
          if (e.shiftKey) {
            useEditorStore.getState().rippleDeleteClip(id);
          } else {
            useEditorStore.getState().deleteClip(id);
          }
        }
        return;
      }
      if (e.key === "v" || e.key === "V") {
        e.preventDefault();
        s.setTimelineTool("select");
        return;
      }
      if (e.key === "c" || e.key === "C") {
        e.preventDefault();
        s.setTimelineTool("razor");
        return;
      }
      if (e.key === "b" || e.key === "B") {
        e.preventDefault();
        s.setTimelineTool("ripple");
        return;
      }
      if (e.key === "y" || e.key === "Y") {
        e.preventDefault();
        s.setTimelineTool("slip");
        return;
      }
      if (e.key === "t" || e.key === "T") {
        e.preventDefault();
        if (e.shiftKey) {
          s.addCaptionAtPlayhead();
        } else {
          s.setTimelineTool("type");
        }
        return;
      }
      if (e.key === "m" || e.key === "M") {
        e.preventDefault();
        s.addMarkerAtPlayhead();
        return;
      }
      if (e.key === "n" || e.key === "N") {
        e.preventDefault();
        s.setTimelineSnap(!s.timelineSnap);
        return;
      }
      if (e.key === "a" || e.key === "A") {
        const aid = s.activeAssetId;
        const asset = aid ? s.assets.find((x) => x.id === aid) : null;
        if (!aid || !asset || !s.timeline) return;
        e.preventDefault();
        const videoTrack = s.timeline.tracks.find((t) => t.kind === "video");
        const lastEnd = (videoTrack?.clips ?? []).reduce(
          (acc, c) => Math.max(acc, c.start + (c.out - c.in)),
          0,
        );
        const dur = asset.durationSeconds ?? 5;
        s.addClip({
          id: `c-${Date.now()}`,
          source: aid,
          in: 0,
          out: dur,
          start: lastEnd,
          transform: { crop: "16:9", zoom: 1, track_face: false },
        });
        return;
      }
      if (e.code === "Space") {
        e.preventDefault();
        s.setPlaying(!s.isPlaying);
        return;
      }
      if (e.key === "j" || e.key === "J") {
        e.preventDefault();
        s.setPlayhead(Math.max(0, s.playhead - 5));
        return;
      }
      if (e.key === "k" || e.key === "K") {
        e.preventDefault();
        s.setPlaying(false);
        return;
      }
      if (e.key === "l" || e.key === "L") {
        e.preventDefault();
        s.setPlayhead(Math.min(dur, s.playhead + 5));
        return;
      }
      if (e.key === "ArrowLeft") {
        e.preventDefault();
        s.setPlayhead(Math.max(0, s.playhead - (e.shiftKey ? 1 : 1 / 30)));
        return;
      }
      if (e.key === "ArrowRight") {
        e.preventDefault();
        s.setPlayhead(Math.min(dur, s.playhead + (e.shiftKey ? 1 : 1 / 30)));
        return;
      }
      if (e.key === "Home") {
        e.preventDefault();
        s.setPlayhead(0);
        return;
      }
      if (e.key === "End") {
        e.preventDefault();
        s.setPlayhead(dur);
        return;
      }
      if (e.key === "i" || e.key === "I") {
        e.preventDefault();
        s.setInPoint(s.playhead);
        return;
      }
      if (e.key === "o" || e.key === "O") {
        e.preventDefault();
        s.setOutPoint(s.playhead);
        return;
      }
    };
    window.addEventListener("keydown", onKeyDown);
    const onClipAction = (e: Event) => {
      const ce = e as CustomEvent<{ action: string; clipId: string }>;
      const action = ce.detail?.action;
      const clipId = ce.detail?.clipId;
      if (!action || !clipId) return;
      const s = useEditorStore.getState();
      const findClip = (id: string): Clip | null => {
        for (const t of s.timeline?.tracks ?? []) {
          for (const c of t.clips ?? []) {
            if (c.id === id) return c;
          }
        }
        return null;
      };
      if (action === "copy") {
        const c = findClip(clipId);
        if (c) clipClipboard.clips = [{ ...c }];
        return;
      }
      if (action === "cut") {
        const c = findClip(clipId);
        if (c) {
          clipClipboard.clips = [{ ...c }];
          s.deleteClip(clipId);
        }
        return;
      }
      if (action === "paste") {
        if (clipClipboard.clips.length === 0) return;
        const sorted = [...clipClipboard.clips].sort((a, b) => a.start - b.start);
        const baseStart = sorted[0]?.start ?? 0;
        const newIds: string[] = [];
        const stamp = Date.now();
        sorted.forEach((c, i) => {
          const offset = c.start - baseStart;
          const newId = `c-${stamp}-${i}`;
          newIds.push(newId);
          s.addClip({ ...c, id: newId, start: s.playhead + offset });
        });
        s.selectClips(newIds);
        return;
      }
      if (action === "duplicate") {
        const c = findClip(clipId);
        if (!c) return;
        const dur = c.out - c.in;
        const newId = `c-${Date.now()}`;
        s.addClip({ ...c, id: newId, start: c.start + dur });
        s.selectClips([newId]);
        return;
      }
      if (action === "delete") {
        s.deleteClip(clipId);
        return;
      }
      if (action === "ripple") {
        s.rippleDeleteClip(clipId);
        return;
      }
      if (action === "split") {
        s.splitClipAtPlayhead(clipId);
        return;
      }
      if (action === "close-gap-before") {
        const target = findClip(clipId);
        if (!target || !s.timeline) return;
        let prevEnd = 0;
        for (const t of s.timeline.tracks) {
          for (const c of t.clips ?? []) {
            if (c.id === clipId) continue;
            const end = c.start + (c.out - c.in);
            if (end <= target.start && end > prevEnd) prevEnd = end;
          }
        }
        if (prevEnd < target.start) {
          s.updateClipStart(clipId, prevEnd);
        }
        return;
      }
    };
    window.addEventListener("frameos:clip-action", onClipAction);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("frameos:clip-action", onClipAction);
    };
  }, []);

  async function onExport(): Promise<void> {
    if (!activeAssetId || !timeline) return;
    setExportError(null);
    setExporting(true);
    try {
      const result: ExportResponse = await apiClient.exportTimeline(
        activeAssetId,
        timeline,
      );
      setLastExportUrl(result.signed_url);
      const filename = `frameos-${Date.now()}.mp4`;
      const a = document.createElement("a");
      a.href = result.signed_url;
      a.download = filename;
      a.target = "_blank";
      a.rel = "noreferrer";
      a.click();
    } catch (err) {
      setExportError(err instanceof Error ? err.message : String(err));
    } finally {
      setExporting(false);
    }
  }

  const canExport = Boolean(activeAssetId && timeline && !isExporting);
  const resolutionLabel = project?.targetAspect === "9:16"
    ? "1080x1920 . 30fps"
    : project?.targetAspect === "1:1"
      ? "1080x1080 . 30fps"
      : "1920x1080 . 30fps";

  return (
    <div className="flex h-screen w-screen flex-col overflow-hidden bg-canvas font-sans text-[11.5px] leading-[1.35] text-fg-default">
      <TopBar
        onExport={onExport}
        exportDisabled={!canExport}
        isExporting={isExporting}
        resolutionLabel={resolutionLabel}
        dirty={false}
      />

      {healthError && (
        <div className="flex h-7 shrink-0 items-center gap-2 border-b border-hairline bg-[rgba(225,96,96,0.12)] px-3 text-[11px] text-danger">
          <CircleAlert className="size-3" />
          <span>backend offline: {healthError}</span>
        </div>
      )}

      {exportError && !isExporting && (
        <div className="flex h-7 shrink-0 items-center gap-2 border-b border-hairline bg-[rgba(225,96,96,0.12)] px-3 text-[11px] text-danger">
          <CircleAlert className="size-3" />
          <span>export failed: {exportError}</span>
          <button
            type="button"
            onClick={() => setExportError(null)}
            className="ml-auto opacity-70 hover:opacity-100"
            aria-label="dismiss"
          >
            <X className="size-3" />
          </button>
        </div>
      )}

      {workspace === "deliver" ? (
        <div className="min-h-0 flex-1 bg-panel">
          <DeliverMode />
        </div>
      ) : workspace === "captions" || workspace === "color" || workspace === "audio" ? (
        <div
          className="grid min-h-0 flex-1"
          style={{ gridTemplateRows: "minmax(0, 1fr) 340px" }}
        >
          <div className="min-h-0">
            {workspace === "captions" && <CaptionsMode />}
            {workspace === "color" && <ColorMode />}
            {workspace === "audio" && <AudioMode />}
          </div>
          <div className="min-h-0 border-t border-hairline bg-timeline">
            <Timeline />
          </div>
        </div>
      ) : (
        <div
          className="grid min-h-0 flex-1"
          style={{
            gridTemplateColumns: "240px minmax(0, 1fr) 360px",
            gridTemplateRows: "minmax(0, 1fr) 340px",
          }}
        >
          <aside
            className="min-h-0 border-r border-hairline bg-panel"
            style={{ gridColumn: 1, gridRow: 1 }}
          >
            <AssetBrowser />
          </aside>

          <section
            className="flex min-h-0 flex-col bg-canvas"
            style={{ gridColumn: 2, gridRow: 1 }}
          >
            <EditStage />
          </section>

          <aside
            className="flex min-h-0 flex-col border-l border-hairline bg-panel"
            style={{ gridColumn: 3, gridRow: 1 }}
          >
            <RightRail
              tab={rightTab}
              setTab={setRightTab}
              pinnedCount={pinnedRefs.length}
              historyOpen={historyOpen}
              setHistoryOpen={setHistoryOpen}
            />
          </aside>

          <div
            className="min-h-0 border-t border-hairline bg-timeline"
            style={{ gridColumn: "1 / 4", gridRow: 2 }}
          >
            <Timeline />
          </div>
        </div>
      )}

      <StatusBar
        pinnedCount={pinnedRefs.length}
        providerLatencyMs={null}
        savedLabel={health ? `${health.env} ${health.version}` : "saving"}
      />
    </div>
  );
}

function EditStage() {
  const activeAssetId = useEditorStore((s) => s.activeAssetId);
  const assets = useEditorStore((s) => s.assets);
  const timeline = useEditorStore((s) => s.timeline);
  const project = useEditorStore((s) => s.project);
  const pinRef = useEditorStore((s) => s.pinRef);
  const monitorView = useEditorStore((s) => s.monitorView);
  const setMonitorView = useEditorStore((s) => s.setMonitorView);
  const setWorkspace = useEditorStore((s) => s.setWorkspace);
  const [moreOpen, setMoreOpen] = useState(false);
  const hasTimeline = Boolean(timeline && timeline.tracks.length > 0);
  const programLabel = project?.name ?? "program";
  const sourceLabel = (assets.find((a) => a.id === activeAssetId)?.filename ?? "no source").replace(
    /\.[^.]+$/,
    "",
  );

  useEffect(() => {
    if (!moreOpen) return;
    const close = () => setMoreOpen(false);
    window.addEventListener("click", close);
    return () => window.removeEventListener("click", close);
  }, [moreOpen]);

  function handlePinMoment() {
    const playhead = useEditorStore.getState().playhead;
    pinRef({
      id: crypto.randomUUID(),
      kind: "frame",
      label: `Moment @ ${fmtTC(playhead)}`,
      range: fmtTC(playhead),
    });
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="flex h-[26px] shrink-0 items-center gap-0 border-b border-hairline bg-panel px-1">
        <PanelTab
          active={monitorView === "source"}
          onClick={() => setMonitorView("source")}
        >
          <Film className="size-3" />
          Source
          <span className="ml-1 text-fg-subtle">{sourceLabel}</span>
        </PanelTab>
        <PanelTab
          active={monitorView === "program"}
          onClick={() => setMonitorView("program")}
        >
          <Play className="size-3" fill="currentColor" />
          Program
          <span className="ml-1 text-fg-subtle">{programLabel}</span>
        </PanelTab>
        <PanelTab
          active={monitorView === "split"}
          onClick={() => setMonitorView("split")}
        >
          <Layers className="size-3" />
          Split
        </PanelTab>
        <PanelTab
          active={monitorView === "effects"}
          onClick={() => setMonitorView("effects")}
        >
          <Layers className="size-3" />
          Effect Controls
        </PanelTab>
        <PanelTab
          active={monitorView === "scopes"}
          onClick={() => setMonitorView("scopes")}
        >
          <ImageIcon className="size-3" />
          Scopes
        </PanelTab>
        <div className="flex-1" />
        <TBtn
          title="Effect controls"
          active={monitorView === "effects"}
          onClick={() => setMonitorView("effects")}
        >
          <Settings className="size-3" />
        </TBtn>
        <div className="relative">
          <TBtn
            title="More"
            active={moreOpen}
            onClick={(e) => {
              e?.stopPropagation();
              setMoreOpen((v) => !v);
            }}
          >
            <MoreHorizontal className="size-3" />
          </TBtn>
          {moreOpen && (
            <div
              className="absolute right-0 top-[26px] z-30 w-44 overflow-hidden rounded-sm border border-hairline bg-panel-2 py-1 shadow-lg"
              onClick={(e) => e.stopPropagation()}
            >
              <MoreMenuItem
                onClick={() => {
                  setMonitorView("split");
                  setMoreOpen(false);
                }}
              >
                Split view
              </MoreMenuItem>
              <MoreMenuItem
                onClick={() => {
                  setMonitorView("scopes");
                  setMoreOpen(false);
                }}
              >
                Scopes
              </MoreMenuItem>
              <MoreMenuItem
                onClick={() => {
                  setWorkspace("color");
                  setMoreOpen(false);
                }}
              >
                Open Color workspace
              </MoreMenuItem>
              <MoreMenuItem
                onClick={() => {
                  setWorkspace("captions");
                  setMoreOpen(false);
                }}
              >
                Open Captions workspace
              </MoreMenuItem>
            </div>
          )}
        </div>
      </div>

      {!hasTimeline ? (
        <div className="min-h-0 flex-1">
          <Preview />
        </div>
      ) : monitorView === "effects" ? (
        <div className="min-h-0 flex-1 bg-panel">
          <Inspector />
        </div>
      ) : monitorView === "scopes" ? (
        <div className="min-h-0 flex-1">
          <ScopesPanel />
        </div>
      ) : monitorView === "source" ? (
        <div className="min-h-0 flex-1">
          <SourceMonitor />
        </div>
      ) : monitorView === "program" ? (
        <div className="min-h-0 flex-1">
          <ProgramMonitor onPinMoment={handlePinMoment} />
        </div>
      ) : (
        <div
          className="grid min-h-0 flex-1 gap-px"
          style={{ gridTemplateColumns: "1fr 1fr", background: "var(--hairline)" }}
        >
          <SourceMonitor />
          <ProgramMonitor onPinMoment={handlePinMoment} />
        </div>
      )}

      <Transport />
    </div>
  );
}

function ScopesPanel() {
  const timeline = useEditorStore((s) => s.timeline);
  const assets = useEditorStore((s) => s.assets);
  const activeAssetId = useEditorStore((s) => s.activeAssetId);
  const playhead = useEditorStore((s) => s.playhead);
  const active = assets.find((a) => a.id === activeAssetId) ?? null;
  const totalClips = (timeline?.tracks ?? []).reduce(
    (n, t) => n + (t.clips?.length ?? 0),
    0,
  );
  const totalCaptions = (timeline?.tracks ?? []).reduce(
    (n, t) => n + (t.captions?.length ?? 0),
    0,
  );
  const aspect = timeline?.metadata.target_aspect ?? "16:9";
  return (
    <div className="flex h-full flex-col gap-3 bg-[#0a0a0c] p-4 text-[11px] text-fg-default">
      <div className="text-[10px] font-semibold uppercase tracking-wider text-fg-muted">
        Scopes . {project_clipsLabel(totalClips, totalCaptions)}
      </div>
      <div className="grid grid-cols-2 gap-3">
        <ScopeCard title="Project">
          <KV k="aspect" v={aspect} />
          <KV k="duration" v={`${(timeline?.duration ?? 0).toFixed(2)}s`} />
          <KV k="playhead" v={`${playhead.toFixed(2)}s`} />
          <KV k="clips" v={String(totalClips)} />
          <KV k="captions" v={String(totalCaptions)} />
          <KV k="tracks" v={String(timeline?.tracks.length ?? 0)} />
        </ScopeCard>
        <ScopeCard title="Active source">
          <KV k="file" v={active?.filename ?? "-"} />
          <KV k="kind" v={active?.kind ?? "-"} />
          <KV k="type" v={active?.contentType ?? "-"} />
          <KV
            k="size"
            v={active ? `${(active.sizeBytes / (1024 * 1024)).toFixed(2)} MB` : "-"}
          />
          <KV
            k="duration"
            v={active?.durationSeconds != null ? `${active.durationSeconds.toFixed(2)}s` : "-"}
          />
          <KV k="signed" v={active?.signedUrl ? "yes" : "no"} />
        </ScopeCard>
      </div>
    </div>
  );
}

function project_clipsLabel(clips: number, captions: number): string {
  return `${clips} clips . ${captions} captions`;
}

function ScopeCard({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="rounded-sm border border-hairline bg-panel-2 p-3">
      <div className="mb-2 text-[10px] font-semibold uppercase tracking-wider text-fg-muted">
        {title}
      </div>
      <div className="flex flex-col gap-1">{children}</div>
    </div>
  );
}

function KV({ k, v }: { k: string; v: string }) {
  return (
    <div className="flex items-center justify-between gap-3 font-mono text-[10.5px]">
      <span className="text-fg-subtle">{k}</span>
      <span className="truncate text-fg-default">{v}</span>
    </div>
  );
}

interface RightRailProps {
  tab: "chat" | "inspector" | "effects";
  setTab: (next: "chat" | "inspector" | "effects") => void;
  pinnedCount: number;
  historyOpen: boolean;
  setHistoryOpen: (next: boolean) => void;
}

function RightRail({ tab, setTab, pinnedCount, historyOpen, setHistoryOpen }: RightRailProps) {
  const recentActions = useEditorStore((s) => s.recentActions);
  const clearRecentActions = useEditorStore((s) => s.clearRecentActions);
  const history = useEditorStore((s) => s.history);
  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="flex h-[26px] shrink-0 items-center gap-0 border-b border-hairline bg-panel px-1">
        <PanelTab active={tab === "chat"} onClick={() => setTab("chat")}>
          <MessageSquare className="size-3" />
          Chat
          {pinnedCount > 0 && (
            <span className="ml-1 inline-flex h-3 items-center rounded-xs bg-accent-soft px-1 font-mono text-[8px] uppercase text-accent">
              {pinnedCount}
            </span>
          )}
        </PanelTab>
        <PanelTab active={tab === "inspector"} onClick={() => setTab("inspector")}>
          <Settings className="size-3" />
          Inspector
        </PanelTab>
        <PanelTab active={tab === "effects"} onClick={() => setTab("effects")}>
          <Layers className="size-3" />
          Effects
        </PanelTab>
        <div className="flex-1" />
        <TBtn
          title="History"
          active={historyOpen}
          onClick={() => setHistoryOpen(!historyOpen)}
        >
          <History className="size-3" />
        </TBtn>
      </div>
      {historyOpen && (
        <div className="border-b border-hairline bg-panel-2 px-2.5 py-2 text-[10.5px]">
          <div className="mb-1.5 flex items-center gap-2">
            <span className="font-semibold uppercase tracking-wider text-fg-muted">History</span>
            <span className="font-mono text-fg-subtle">
              {history.past.length} undo · {history.future.length} redo
            </span>
            <div className="flex-1" />
            <button
              type="button"
              onClick={() => clearRecentActions()}
              className="inline-flex h-[18px] items-center rounded-sm bg-panel-3 px-1.5 text-[10px] text-fg-default hover:bg-panel-4"
            >
              Clear
            </button>
          </div>
          {recentActions.length === 0 ? (
            <div className="py-1 text-fg-subtle">No recent actions yet.</div>
          ) : (
            <ul className="flex flex-col gap-[2px]">
              {recentActions.map((a) => (
                <li
                  key={a.id + a.at}
                  className="flex items-center gap-2 font-mono text-fg-default"
                >
                  <span className="truncate">{a.label}</span>
                  {a.shortcut && (
                    <span className="ml-auto text-fg-subtle">{a.shortcut}</span>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
      <div className="min-h-0 flex-1">
        {tab === "chat" && <ChatPanel />}
        {tab === "inspector" && <Inspector />}
        {tab === "effects" && <EffectsList />}
      </div>
    </div>
  );
}

interface PanelTabProps {
  active?: boolean;
  onClick?: () => void;
  children: React.ReactNode;
}

function PanelTab({ active, onClick, children }: PanelTabProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "inline-flex h-[26px] items-center gap-1 border-b-2 px-2.5 text-[10.5px] -mb-px transition-colors",
        active
          ? "border-accent text-fg-strong"
          : "border-transparent text-fg-muted hover:text-fg-default",
      )}
    >
      {children}
    </button>
  );
}

interface TBtnProps {
  title?: string;
  active?: boolean;
  onClick?: (e?: React.MouseEvent) => void;
  children: React.ReactNode;
}

function TBtn({ title, active, onClick, children }: TBtnProps) {
  return (
    <button
      type="button"
      title={title}
      onClick={(e) => onClick?.(e)}
      className={cn(
        "grid h-[22px] w-[22px] place-items-center rounded-sm transition-colors",
        active
          ? "bg-accent-soft text-accent"
          : "text-fg-muted hover:bg-panel-3 hover:text-fg-strong",
      )}
    >
      {children}
    </button>
  );
}

interface MoreMenuItemProps {
  onClick: () => void;
  children: React.ReactNode;
}

function MoreMenuItem({ onClick, children }: MoreMenuItemProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex w-full items-center px-2.5 py-1 text-left text-[11px] text-fg-default transition-colors hover:bg-panel-3"
    >
      {children}
    </button>
  );
}

interface EffectGroup {
  name: string;
  items: ReadonlyArray<string>;
}

const EFFECT_GROUPS: ReadonlyArray<EffectGroup> = [
  { name: "Video Effects", items: ["Lumetri Color", "Gaussian Blur", "Crop", "Levels", "Curves", "Warp Stabilizer"] },
  { name: "Transitions", items: ["Cross Dissolve", "Dip to Black", "Push", "Wipe", "Iris"] },
  { name: "Audio Effects", items: ["Parametric EQ", "DeEsser", "Compressor", "Reverb", "Studio Reverb"] },
  { name: "AI . Generative", items: ["Auto reframe", "Speech enhance", "Object removal", "Scene fill"] },
];

function EffectsList() {
  const [search, setSearch] = useState("");
  const setWorkspace = useEditorStore((s) => s.setWorkspace);
  const pushRecentAction = useEditorStore((s) => s.pushRecentAction);

  function pickEffect(name: string, isAi: boolean) {
    if (isAi) {
      window.dispatchEvent(
        new CustomEvent("frameos:effect-picked", { detail: { name } }),
      );
      pushRecentAction({
        id: `eff-${name}-${Date.now()}`,
        label: `Add ${name}`,
        icon: "sparkles",
      });
      return;
    }
    if (name.toLowerCase().includes("lumetri") || name.toLowerCase().includes("curves") || name.toLowerCase().includes("levels")) {
      setWorkspace("color");
    }
    pushRecentAction({
      id: `eff-${name}-${Date.now()}`,
      label: `Add ${name}`,
      icon: "sparkles",
    });
  }

  const q = search.trim().toLowerCase();
  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="border-b border-hairline px-2.5 py-2">
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search effects"
          className="flex h-6 w-full items-center rounded-sm border border-hairline bg-input px-2 text-[11px] text-fg-default outline-none placeholder:text-fg-subtle focus:border-accent"
        />
      </div>
      <div className="nle-scroll min-h-0 flex-1 py-1.5">
        {EFFECT_GROUPS.map((g) => {
          const items = q
            ? g.items.filter((it) => it.toLowerCase().includes(q))
            : g.items;
          if (items.length === 0) return null;
          return (
            <div key={g.name}>
              <div className="px-2.5 pb-1 pt-2.5 text-[9.5px] font-semibold uppercase tracking-wider text-fg-subtle">
                {g.name}
              </div>
              {items.map((it) => {
                const isAi = g.name.includes("AI");
                const isTransition = g.name === "Transitions";
                return (
                  <button
                    key={it}
                    type="button"
                    draggable
                    onDragStart={(e) => {
                      e.dataTransfer.effectAllowed = "copy";
                      e.dataTransfer.setData("text/effect-name", it);
                      e.dataTransfer.setData(
                        "text/effect-kind",
                        isTransition ? "transition" : isAi ? "ai" : "video",
                      );
                    }}
                    onClick={() => pickEffect(it, isAi)}
                    title={`Drag onto a timeline clip to apply "${it}"`}
                    className="flex w-full cursor-grab items-center gap-2 px-3 py-1 text-left text-[11px] text-fg-default transition-colors hover:bg-panel-2 active:cursor-grabbing"
                  >
                    {isAi ? (
                      <Sparkles className="size-3 text-gen" />
                    ) : (
                      <Zap className="size-3 text-fg-muted" />
                    )}
                    <span>{it}</span>
                  </button>
                );
              })}
            </div>
          );
        })}
      </div>
    </div>
  );
}
