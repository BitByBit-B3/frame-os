import { useEffect, useState } from "react";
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

export function Editor() {
  const [health, setHealth] = useState<HealthStatus | null>(null);
  const [healthError, setHealthError] = useState<string | null>(null);
  const [exportError, setExportError] = useState<string | null>(null);
  const [rightTab, setRightTab] = useState<"chat" | "inspector" | "effects">("chat");
  const activeAssetId = useEditorStore((s) => s.activeAssetId);
  const timeline = useEditorStore((s) => s.timeline);
  const workspace = useEditorStore((s) => s.workspace);
  const isExporting = useEditorStore((s) => s.isExporting);
  const setExporting = useEditorStore((s) => s.setExporting);
  const setLastExportUrl = useEditorStore((s) => s.setLastExportUrl);
  const pinnedRefs = useEditorStore((s) => s.pinnedRefs);
  const project = useEditorStore((s) => s.project);

  useEffect(() => {
    apiClient
      .health()
      .then(setHealth)
      .catch((err: unknown) => {
        setHealthError(err instanceof Error ? err.message : String(err));
      });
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
  const hasTimeline = Boolean(timeline && timeline.tracks.length > 0);
  const useRichMonitors = Boolean(activeAssetId && hasTimeline);
  const programLabel = project?.name ?? "program";
  const sourceLabel = (assets.find((a) => a.id === activeAssetId)?.filename ?? "no source").replace(
    /\.[^.]+$/,
    "",
  );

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
        <PanelTab>
          <Film className="size-3" />
          Source
          <span className="ml-1 text-fg-subtle">{sourceLabel}</span>
        </PanelTab>
        <PanelTab active>
          <Play className="size-3" fill="currentColor" />
          Program
          <span className="ml-1 text-fg-subtle">{programLabel}</span>
        </PanelTab>
        <PanelTab>
          <Layers className="size-3" />
          Effect Controls
        </PanelTab>
        <PanelTab>
          <ImageIcon className="size-3" />
          Scopes
        </PanelTab>
        <div className="flex-1" />
        <TBtn title="Settings">
          <Settings className="size-3" />
        </TBtn>
        <TBtn title="More">
          <MoreHorizontal className="size-3" />
        </TBtn>
      </div>

      {useRichMonitors ? (
        <div
          className="grid min-h-0 flex-1 gap-px"
          style={{ gridTemplateColumns: "1fr 1fr", background: "var(--hairline)" }}
        >
          <SourceMonitor />
          <ProgramMonitor onPinMoment={handlePinMoment} />
        </div>
      ) : (
        <div className="min-h-0 flex-1">
          <Preview />
        </div>
      )}

      <Transport />
    </div>
  );
}

interface RightRailProps {
  tab: "chat" | "inspector" | "effects";
  setTab: (next: "chat" | "inspector" | "effects") => void;
  pinnedCount: number;
}

function RightRail({ tab, setTab, pinnedCount }: RightRailProps) {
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
        <TBtn title="History">
          <History className="size-3" />
        </TBtn>
      </div>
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
  onClick?: () => void;
  children: React.ReactNode;
}

function TBtn({ title, active, onClick, children }: TBtnProps) {
  return (
    <button
      type="button"
      title={title}
      onClick={onClick}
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
  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="border-b border-hairline px-2.5 py-2">
        <div className="flex h-6 items-center gap-1.5 rounded-sm border border-hairline bg-input px-2 text-[11px] text-fg-subtle">
          Search effects
        </div>
      </div>
      <div className="nle-scroll min-h-0 flex-1 py-1.5">
        {EFFECT_GROUPS.map((g) => (
          <div key={g.name}>
            <div className="px-2.5 pb-1 pt-2.5 text-[9.5px] font-semibold uppercase tracking-wider text-fg-subtle">
              {g.name}
            </div>
            {g.items.map((it) => {
              const isAi = g.name.includes("AI");
              return (
                <div
                  key={it}
                  className="flex cursor-pointer items-center gap-2 px-3 py-1 text-[11px] text-fg-default transition-colors hover:bg-panel-2"
                >
                  {isAi ? (
                    <Sparkles className="size-3 text-gen" />
                  ) : (
                    <Zap className="size-3 text-fg-muted" />
                  )}
                  <span>{it}</span>
                </div>
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
}
