import { useEffect, useMemo, useRef, useState } from "react";
import {
  Download,
  Film,
  ChevronDown,
  CircleAlert,
  CircleCheck,
  Loader2,
  FolderOpen,
  X,
} from "lucide-react";
import { save } from "@tauri-apps/plugin-dialog";
import { writeFile } from "@tauri-apps/plugin-fs";
import { invoke } from "@tauri-apps/api/core";
import { apiClient } from "@/lib/api";
import {
  useEditorStore,
  type RenderJob,
  type RenderStatus,
} from "@/stores/editor-store";

interface Preset {
  name: string;
  aspect: string;
}

const PRESETS: ReadonlyArray<Preset> = [
  { name: "YouTube 1080p", aspect: "16:9" },
  { name: "YouTube 4K", aspect: "16:9" },
  { name: "TikTok", aspect: "9:16" },
  { name: "Instagram Reel", aspect: "9:16" },
  { name: "Square", aspect: "1:1" },
  { name: "Twitter", aspect: "16:9" },
  { name: "Audio MP3", aspect: "-" },
  { name: "Custom", aspect: "-" },
];

function formatBytes(bytes: number): string {
  if (bytes <= 0) return "0 B";
  const units = ["B", "KB", "MB", "GB"];
  const idx = Math.min(units.length - 1, Math.floor(Math.log(bytes) / Math.log(1024)));
  return `${(bytes / Math.pow(1024, idx)).toFixed(idx === 0 ? 0 : 1)} ${units[idx]}`;
}

export function DeliverMode() {
  const [activePreset, setActivePreset] = useState("YouTube 1080p");
  const [destinationPath, setDestinationPath] = useState<string | null>(null);
  const renderJobs = useEditorStore((s) => s.renderJobs);
  const addRenderJob = useEditorStore((s) => s.addRenderJob);
  const updateRenderJob = useEditorStore((s) => s.updateRenderJob);
  const timeline = useEditorStore((s) => s.timeline);
  const activeAssetId = useEditorStore((s) => s.activeAssetId);
  const abortersRef = useRef<Map<string, AbortController>>(new Map());

  const rendering = renderJobs.filter((j) => j.status === "rendering").length;
  const done = renderJobs.filter((j) => j.status === "done").length;

  const presetFilename = useMemo(() => {
    const slug = activePreset.replace(/\s+/g, "-").toLowerCase();
    return `${slug}.mp4`;
  }, [activePreset]);

  async function pickDestination(): Promise<string | null> {
    try {
      const choice = await save({
        title: "Choose render destination",
        defaultPath: destinationPath ?? `~/Movies/${presetFilename}`,
        filters: [{ name: "MP4 video", extensions: ["mp4"] }],
      });
      if (typeof choice === "string" && choice.length > 0) {
        setDestinationPath(choice);
        return choice;
      }
      return null;
    } catch (err) {
      console.error("save dialog error", err);
      return null;
    }
  }

  async function onRender() {
    if (!timeline || !activeAssetId) return;

    let target = destinationPath;
    if (!target) {
      target = await pickDestination();
      if (!target) return;
    }

    const id = crypto.randomUUID();
    const aspect = PRESETS.find((p) => p.name === activePreset)?.aspect ?? "16:9";
    const filename = target.split("/").pop() ?? presetFilename;
    addRenderJob({
      id,
      name: filename,
      status: "rendering",
      pct: 5,
      startedAt: Date.now(),
    });

    const aborter = new AbortController();
    abortersRef.current.set(id, aborter);

    try {
      const response = await apiClient.exportTimeline(activeAssetId, timeline);
      if (aborter.signal.aborted) {
        throw new Error("cancelled");
      }
      updateRenderJob(id, { pct: 60 });

      const fileRes = await fetch(response.signed_url, { signal: aborter.signal });
      if (!fileRes.ok) {
        throw new Error(`download ${fileRes.status}`);
      }
      const buf = new Uint8Array(await fileRes.arrayBuffer());
      if (aborter.signal.aborted) {
        throw new Error("cancelled");
      }
      updateRenderJob(id, { pct: 90 });
      await writeFile(target, buf);

      updateRenderJob(id, {
        status: "done",
        pct: 100,
        signedUrl: response.signed_url,
        localPath: target,
        sizeBytes: buf.byteLength,
        finishedAt: Date.now(),
      });
    } catch (err) {
      const cancelled = aborter.signal.aborted;
      updateRenderJob(id, {
        status: "failed",
        error: cancelled
          ? "cancelled"
          : err instanceof Error
            ? err.message
            : String(err),
        finishedAt: Date.now(),
      });
    } finally {
      abortersRef.current.delete(id);
    }
    void aspect;
  }

  function cancelJob(id: string) {
    const aborter = abortersRef.current.get(id);
    if (aborter) aborter.abort();
  }

  useEffect(() => {
    return () => {
      for (const a of abortersRef.current.values()) a.abort();
      abortersRef.current.clear();
    };
  }, []);

  return (
    <div className="grid h-full min-h-0 grid-cols-[320px_1fr] gap-3.5 overflow-auto bg-panel p-3.5">
      <div className="flex flex-col gap-2.5">
        <SectionHead>Preset</SectionHead>
        <div className="grid grid-cols-2 gap-1">
          {PRESETS.map((p) => {
            const isActive = p.name === activePreset;
            return (
              <button
                key={p.name}
                type="button"
                onClick={() => setActivePreset(p.name)}
                className="cursor-pointer rounded-sm px-2.5 py-2 text-left text-[11px]"
                style={{
                  background: isActive ? "var(--accent-soft)" : "var(--bg-panel-2)",
                  color: isActive ? "var(--accent)" : "var(--fg-default)",
                  border: `1px solid ${isActive ? "var(--accent)" : "var(--hairline)"}`,
                }}
              >
                <div className="font-medium">{p.name}</div>
                <div className="font-mono text-[9px] opacity-70">{p.aspect}</div>
              </button>
            );
          })}
        </div>

        <SectionHead className="pt-1.5">Settings</SectionHead>
        <Row label="Codec">
          <DropdownButton>H.264</DropdownButton>
        </Row>
        <Row label="Resolution">
          <span className="font-mono text-[11px]">1920 x 1080</span>
        </Row>
        <Row label="Frame rate">
          <span className="font-mono text-[11px]">30 fps</span>
        </Row>
        <Row label="Bitrate">
          <DropdownButton>High - 18 Mbps</DropdownButton>
        </Row>
        <Row label="Audio">
          <span className="text-[11px]">AAC 320 kbps</span>
        </Row>
        <Row label="Range">
          <DropdownButton>Timeline</DropdownButton>
        </Row>
        <Row label="Destination">
          <button
            type="button"
            onClick={() => void pickDestination()}
            className="inline-flex h-5 max-w-[180px] items-center gap-1 rounded-sm bg-panel-2 px-1.5 text-[10px] text-fg-default hover:bg-panel-3"
            title={destinationPath ?? "Pick a destination"}
          >
            <FolderOpen className="size-2.5 shrink-0" />
            <span className="truncate font-mono">
              {destinationPath ? truncatePath(destinationPath) : "Pick folder..."}
            </span>
          </button>
        </Row>

        <button
          type="button"
          onClick={() => void onRender()}
          disabled={!timeline || !activeAssetId}
          className="mt-auto inline-flex h-9 items-center justify-center gap-1.5 rounded-sm bg-accent px-3 text-[12px] font-medium text-white hover:bg-accent-hover disabled:opacity-50"
        >
          <Download className="size-3.5" />
          Render
        </button>
      </div>

      <div>
        <div className="flex items-center gap-2">
          <SectionHead>Render queue</SectionHead>
          <div className="flex-1" />
          {renderJobs.length > 0 && (
            <span className="inline-flex h-[18px] items-center gap-1 rounded-sm bg-panel-2 px-1.5 text-[10px] text-fg-muted">
              <span
                className="size-[5px] rounded-full"
                style={{
                  background: rendering > 0 ? "var(--accent)" : "var(--success)",
                }}
              />
              {rendering} rendering - {done} done
            </span>
          )}
        </div>
        <div className="mt-2.5 flex flex-col gap-1.5">
          {renderJobs.length === 0 ? (
            <EmptyRenderQueue />
          ) : (
            renderJobs.map((job) => (
              <RenderJobRow key={job.id} job={job} onCancel={() => cancelJob(job.id)} />
            ))
          )}
        </div>
      </div>
    </div>
  );
}

function EmptyRenderQueue() {
  return (
    <div className="rounded-sm border border-dashed border-hairline bg-panel p-5 text-center">
      <Film className="mx-auto size-7 text-fg-faint" />
      <div className="mt-2 text-[11px] text-fg-muted">No renders yet</div>
      <div className="mt-1 text-[10px] text-fg-subtle">
        Click Render to export the timeline
      </div>
    </div>
  );
}

function RenderJobRow({
  job,
  onCancel,
}: {
  job: RenderJob;
  onCancel: () => void;
}) {
  async function openFile() {
    if (job.localPath) {
      try {
        await invoke("open_path", { path: job.localPath });
        return;
      } catch (err) {
        console.error("open_path failed", err);
      }
    }
    if (job.signedUrl) window.open(job.signedUrl, "_blank");
  }
  async function revealFile() {
    if (!job.localPath) return;
    try {
      await invoke("reveal_in_finder", { path: job.localPath });
    } catch (err) {
      console.error("reveal_in_finder failed", err);
    }
  }
  return (
    <div className="rounded-sm bg-panel-2 p-2.5">
      <div className="flex items-center gap-2">
        <Film className="size-3 text-fg-muted" />
        <span className="font-mono text-[11px] font-medium">{job.name}</span>
        <div className="flex-1" />
        <StatusPill status={job.status} />
        {job.status === "rendering" && (
          <button
            type="button"
            onClick={onCancel}
            title="Cancel render"
            className="inline-flex h-[18px] items-center gap-1 rounded-sm bg-danger/15 px-1.5 text-[10px] text-danger hover:bg-danger/30"
          >
            <X className="size-2.5" />
            Cancel
          </button>
        )}
      </div>
      {job.status === "rendering" && (
        <>
          <div
            className="mt-2 h-[3px] rounded-full"
            style={{ background: "var(--bg-panel-3)" }}
          >
            <div
              className="h-full rounded-full bg-accent"
              style={{ width: `${job.pct ?? 0}%` }}
            />
          </div>
          <div className="mt-1 flex justify-between font-mono text-[9.5px] text-fg-muted">
            <span>{job.pct ?? 0}%</span>
          </div>
        </>
      )}
      {job.status === "done" && (
        <>
          {job.localPath && (
            <div className="mt-1.5 truncate font-mono text-[9.5px] text-fg-muted" title={job.localPath}>
              {job.localPath}
            </div>
          )}
          <div className="mt-1.5 flex items-center gap-1.5 text-[10.5px]">
            <span className="text-fg-muted">
              {job.sizeBytes ? formatBytes(job.sizeBytes) : "ready"}
            </span>
            <div className="flex-1" />
            <button
              type="button"
              onClick={() => void openFile()}
              className="inline-flex h-[18px] items-center gap-1 rounded-sm bg-panel-2 px-1.5 text-[10px] text-fg-default hover:bg-panel-3"
            >
              Open
            </button>
            {job.localPath && (
              <button
                type="button"
                onClick={() => void revealFile()}
                className="inline-flex h-[18px] items-center gap-1 rounded-sm bg-panel-2 px-1.5 text-[10px] text-fg-default hover:bg-panel-3"
              >
                <FolderOpen className="size-2.5" />
                Show in Finder
              </button>
            )}
            {job.signedUrl && (
              <a
                href={job.signedUrl}
                download
                className="inline-flex h-[18px] items-center gap-1 rounded-sm px-1.5 text-[10px] text-fg-muted hover:bg-panel-3 hover:text-fg-default"
              >
                Download
              </a>
            )}
          </div>
        </>
      )}
      {job.status === "failed" && (
        <div className="mt-1.5 font-mono text-[10px] text-danger">{job.error}</div>
      )}
    </div>
  );
}

function truncatePath(p: string): string {
  if (p.length <= 32) return p;
  const parts = p.split("/");
  if (parts.length <= 2) return "..." + p.slice(-29);
  return ".../" + parts.slice(-2).join("/");
}

function StatusPill({ status }: { status: RenderStatus }) {
  if (status === "rendering") {
    return (
      <span
        className="inline-flex h-[18px] items-center gap-1 rounded-sm px-1.5 text-[10px]"
        style={{ background: "rgba(168,120,255,0.18)", color: "var(--gen)" }}
      >
        <Loader2 className="size-2.5 animate-spin" />
        rendering
      </span>
    );
  }
  if (status === "done") {
    return (
      <span
        className="inline-flex h-[18px] items-center gap-1 rounded-sm px-1.5 text-[10px]"
        style={{ background: "rgba(78,192,122,0.18)", color: "var(--success)" }}
      >
        <CircleCheck className="size-2.5" />
        done
      </span>
    );
  }
  return (
    <span
      className="inline-flex h-[18px] items-center gap-1 rounded-sm px-1.5 text-[10px]"
      style={{ background: "rgba(225,96,96,0.18)", color: "var(--danger)" }}
    >
      <CircleAlert className="size-2.5" />
      failed
    </span>
  );
}

function DropdownButton({ children }: { children: React.ReactNode }) {
  return (
    <button
      type="button"
      className="inline-flex h-5 items-center gap-1 rounded-sm bg-panel-2 px-1.5 text-[10.5px] text-fg-default hover:bg-panel-3"
    >
      {children}
      <ChevronDown className="size-2.5" />
    </button>
  );
}

function SectionHead({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={`text-[9px] font-semibold uppercase tracking-wider text-fg-subtle ${className}`}
    >
      {children}
    </div>
  );
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-3 py-1 text-[11px]">
      <span className="text-fg-muted">{label}</span>
      <div className="flex min-w-0 justify-end">{children}</div>
    </div>
  );
}
