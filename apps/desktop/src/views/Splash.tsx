import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Plus,
  FolderOpen,
  Sparkles,
  Upload,
  Settings,
  History,
  Search,
  MoreVertical,
  CircleCheck,
  CircleAlert,
  Loader2,
} from "lucide-react";
import { Kbd } from "@/components/atoms/Kbd";
import { ClipThumb } from "@/components/atoms/ClipThumb";
import { apiClient, type AssetSummary, type HealthStatus, type ProjectDTO } from "@/lib/api";
import { useEditorStore, type Asset, type Project } from "@/stores/editor-store";
import { fmtRelative, fmtTime } from "@/lib/time";
import { cn } from "@/lib/utils";

type BackendState = "checking" | "online" | "offline";

function toProject(dto: ProjectDTO): Project {
  return {
    id: dto.id,
    name: dto.name,
    createdAt: dto.createdAt,
    updatedAt: dto.updatedAt,
    targetAspect: dto.targetAspect,
    durationSeconds: dto.durationSeconds,
    assetCount: dto.assetCount,
  };
}

function summaryToAsset(raw: AssetSummary): Asset {
  return {
    id: raw.asset_id,
    filename: raw.filename,
    sizeBytes: raw.size_bytes,
    signedUrl: raw.signed_url,
    geminiFileName: raw.gemini_file_name,
    durationSeconds: raw.duration_seconds,
    contentType: raw.content_type,
    kind: raw.kind,
    status: "ready",
    pipeline: {
      upload: "ok",
      transcript: "idle",
      frames: "idle",
      timeline: "idle",
    },
  };
}

function ignoreBackendFailure(): void {
  return;
}

function openExistingProjectPlaceholder(): void {
  return;
}

export function Splash() {
  const projects = useEditorStore((s) => s.projects);
  const setProjects = useEditorStore((s) => s.setProjects);
  const setActiveProject = useEditorStore((s) => s.setActiveProject);
  const setCurrentView = useEditorStore((s) => s.setCurrentView);
  const setProject = useEditorStore((s) => s.setProject);
  const addAsset = useEditorStore((s) => s.addAsset);
  const reset = useEditorStore((s) => s.reset);

  const [filter, setFilter] = useState("");
  const [backend, setBackend] = useState<BackendState>("checking");
  const [health, setHealth] = useState<HealthStatus | null>(null);

  useEffect(() => {
    apiClient
      .health()
      .then((h) => {
        setHealth(h);
        setBackend("online");
      })
      .catch(() => setBackend("offline"));
  }, []);

  useEffect(() => {
    apiClient
      .listProjects()
      .then((rows) => setProjects(rows.map(toProject)))
      .catch(ignoreBackendFailure);
  }, [setProjects]);

  const filtered = useMemo(() => {
    const q = filter.trim().toLowerCase();
    if (!q) return projects;
    return projects.filter((p) => p.name.toLowerCase().includes(q));
  }, [projects, filter]);

  const startWizard = useCallback(() => {
    reset();
    setCurrentView("wizard");
  }, [reset, setCurrentView]);

  const openProject = useCallback(
    (id: string) => {
      reset();
      setActiveProject(id);
      const target = projects.find((p) => p.id === id);
      if (target) setProject(target);
      setCurrentView("editor");
      apiClient
        .listProjectAssets(id)
        .then((rows) => {
          const existing = new Set(
            useEditorStore.getState().assets.map((a) => a.id),
          );
          for (const raw of rows) {
            if (existing.has(raw.asset_id)) continue;
            addAsset(summaryToAsset(raw));
          }
        })
        .catch(ignoreBackendFailure);
    },
    [projects, reset, setActiveProject, setCurrentView, setProject, addAsset],
  );

  const recentCount = projects.length;

  return (
    <div className="flex h-screen w-screen flex-col bg-canvas text-fg-default">
      <header className="flex h-9 shrink-0 items-center gap-2.5 border-b border-hairline bg-toolbar px-2.5 text-[11px]">
        <div className="flex min-w-[200px] items-center gap-1.5 font-medium text-fg-strong">
          <div className="grid size-[18px] place-items-center rounded-sm bg-accent text-[10px] font-bold text-white">
            F
          </div>
          <span>FrameOS</span>
          <span className="text-fg-faint">·</span>
          <span className="font-normal text-fg-subtle">v0.1.0</span>
        </div>
        <div className="flex-1" />
        <button
          type="button"
          title="Settings"
          className="grid size-6 place-items-center rounded-sm text-fg-muted transition-colors hover:bg-panel-3 hover:text-fg-strong"
        >
          <Settings className="size-3" />
        </button>
      </header>

      <main className="grid min-h-0 flex-1 grid-cols-2">
        <section className="flex flex-col gap-4 bg-canvas px-7 py-7">
          <div>
            <h1 className="text-[22px] font-bold leading-tight tracking-tight text-fg-strong">
              Open a project
            </h1>
            <p className="mt-1 text-[12px] leading-relaxed text-fg-muted">
              Chat-first AI video editor. Drop in raw footage, tell it what you want,
              get an editable timeline.
            </p>
          </div>

          <div className="flex flex-col gap-1.5">
            <LaunchCard
              icon={<Plus className="size-3.5" />}
              iconBg="bg-accent"
              iconColor="text-white"
              title="New project"
              hint="Drop video · pick goal · auto-edit"
              kbd="⌘N"
              onClick={startWizard}
            />
            <LaunchCard
              icon={<FolderOpen className="size-3.5" />}
              iconBg="bg-panel-3"
              iconColor="text-fg-default"
              title="Open existing..."
              hint=".frameos / .fcpxml / .xml"
              kbd="⌘O"
              onClick={openExistingProjectPlaceholder}
            />
            <LaunchCard
              icon={<Sparkles className="size-3.5" />}
              iconBg="bg-[rgba(168,120,255,0.18)]"
              iconColor="text-gen"
              title="Try the sample"
              hint="Sample footage from samples/"
              onClick={startWizard}
            />
          </div>

          <div className="mt-1 border-[1.5px] border-dashed border-border-strong bg-panel px-4 py-6 text-center">
            <Upload className="mx-auto size-5 text-fg-muted" />
            <div className="mt-1.5 text-[11.5px] text-fg-muted">Drop video here</div>
            <div className="mt-1 font-mono text-[9.5px] text-fg-subtle">
              MP4 · MOV · MKV · WebM · ProRes
            </div>
          </div>

          <div className="mt-auto flex gap-3 text-[10px] text-fg-subtle">
            <button type="button" className="transition-colors hover:text-fg-default">
              Settings
            </button>
            <span>·</span>
            <button type="button" className="transition-colors hover:text-fg-default">
              Docs
            </button>
            <span>·</span>
            <button type="button" className="transition-colors hover:text-fg-default">
              About
            </button>
            <span>·</span>
            <button type="button" className="transition-colors hover:text-fg-default">
              Quit
            </button>
          </div>
        </section>

        <section className="flex min-h-0 flex-col border-l border-hairline bg-panel">
          <div className="flex h-8 shrink-0 items-center gap-1.5 border-b border-hairline px-2.5">
            <History className="size-3 text-fg-muted" />
            <span className="text-[10.5px] font-semibold uppercase tracking-wider text-fg-muted">
              Recent
            </span>
            <div className="flex-1" />
            <div className="flex h-5 w-36 items-center gap-1.5 rounded-sm border border-hairline bg-input px-2 text-[11px]">
              <Search className="size-2.5 text-fg-subtle" />
              <input
                type="text"
                value={filter}
                onChange={(event) => setFilter(event.target.value)}
                placeholder="Filter"
                className="h-full flex-1 border-none bg-transparent text-fg-default outline-none placeholder:text-fg-subtle"
              />
            </div>
          </div>

          <div className="grid shrink-0 grid-cols-[40px_1fr_80px_80px_24px] gap-2 border-b border-hairline px-3 py-1.5 text-[9px] font-semibold uppercase tracking-wider text-fg-subtle">
            <span />
            <span>Name</span>
            <span>Duration</span>
            <span>Modified</span>
            <span />
          </div>

          <div className="nle-scroll flex-1">
            {filtered.length === 0 ? (
              <div className="px-3 py-8 text-center text-[11px] text-fg-subtle">
                {projects.length === 0
                  ? "No projects yet. Create one to get started."
                  : "No matches."}
              </div>
            ) : (
              filtered.map((project, index) => (
                <button
                  key={project.id}
                  type="button"
                  onClick={() => openProject(project.id)}
                  className="grid w-full grid-cols-[40px_1fr_80px_80px_24px] items-center gap-2 border-b border-hairline-soft px-3 py-1.5 text-left text-[11px] transition-colors hover:bg-panel-2"
                >
                  <ClipThumb
                    palette={index % 12}
                    count={2}
                    style={{ width: 34, height: 19 }}
                  />
                  <span className="truncate font-mono font-medium text-fg-strong">
                    {project.name}
                  </span>
                  <span className="font-mono text-[10px] text-fg-muted">
                    {project.durationSeconds != null
                      ? fmtTime(project.durationSeconds)
                      : "—"}
                  </span>
                  <span className="font-mono text-[10px] text-fg-muted">
                    {fmtRelative(project.updatedAt ?? project.createdAt)}
                  </span>
                  <MoreVertical className="size-3 text-fg-faint" />
                </button>
              ))
            )}
          </div>
        </section>
      </main>

      <footer className="flex h-[22px] shrink-0 items-center gap-3 border-t border-hairline bg-toolbar px-2.5 font-mono text-[10px] text-fg-muted">
        <span>FrameOS v0.1.0</span>
        <span className="h-2.5 w-px bg-hairline" />
        <span>
          {recentCount} recent{recentCount === 1 ? "" : ""}
        </span>
        <div className="ml-auto flex items-center gap-3">
          <BackendStat state={backend} health={health} />
          <span className="h-2.5 w-px bg-hairline" />
          <ProviderStat />
        </div>
      </footer>
    </div>
  );
}

interface LaunchCardProps {
  icon: React.ReactNode;
  iconBg: string;
  iconColor: string;
  title: string;
  hint: string;
  kbd?: string;
  onClick: () => void;
}

function LaunchCard({
  icon,
  iconBg,
  iconColor,
  title,
  hint,
  kbd,
  onClick,
}: LaunchCardProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex w-full items-center gap-2.5 rounded-sm border border-hairline bg-panel px-3 py-2 text-left transition-colors hover:border-border hover:bg-panel-2"
    >
      <div
        className={cn(
          "grid size-[26px] shrink-0 place-items-center rounded-sm",
          iconBg,
          iconColor,
        )}
      >
        {icon}
      </div>
      <div className="flex-1">
        <div className="text-[12px] font-semibold text-fg-strong">{title}</div>
        <div className="text-[10.5px] text-fg-muted">{hint}</div>
      </div>
      {kbd && <Kbd>{kbd}</Kbd>}
    </button>
  );
}

interface BackendStatProps {
  state: BackendState;
  health: HealthStatus | null;
}

function BackendStat({ state, health }: BackendStatProps) {
  if (state === "checking") {
    return (
      <span className="flex items-center gap-1.5">
        <Loader2 className="size-2.5 animate-spin text-fg-muted" />
        <span>Backend checking</span>
      </span>
    );
  }
  if (state === "offline") {
    return (
      <span className="flex items-center gap-1.5 text-danger">
        <CircleAlert className="size-2.5" />
        <span>Backend offline</span>
      </span>
    );
  }
  return (
    <span className="flex items-center gap-1.5">
      <span className="size-[5px] rounded-full bg-success" />
      <span>Backend healthy{health ? ` · ${health.version}` : ""}</span>
    </span>
  );
}

function ProviderStat() {
  const provider = useEditorStore((s) => s.provider);
  return (
    <span className="flex items-center gap-1.5">
      <CircleCheck className="size-2.5 text-success" />
      <span>{provider === "gemini" ? "Gemini connected" : "Ollama local"}</span>
    </span>
  );
}
