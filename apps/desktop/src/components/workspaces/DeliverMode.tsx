import { useState } from "react";
import { Download, Film, ChevronDown, CircleAlert, CircleCheck, Loader2 } from "lucide-react";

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

type RenderStatus = "rendering" | "done" | "failed";

interface RenderJobSpec {
  name: string;
  status: RenderStatus;
  pct?: number;
  cost?: string;
  frames?: string;
  size?: string;
  err?: string;
}

const RENDER_JOBS: ReadonlyArray<RenderJobSpec> = [
  {
    name: "viral-hook.mp4",
    status: "rendering",
    pct: 42,
    cost: "$0.04",
    frames: "2,015 / 4,800",
  },
  { name: "full-edit-9x16.mp4", status: "done", size: "12.4 MB" },
  { name: "thumbnail-grid.png", status: "done", size: "2.1 MB" },
  {
    name: "bad-export.mp4",
    status: "failed",
    err: "ffmpeg: codec mismatch on track A3",
  },
];

export function DeliverMode() {
  const [activePreset, setActivePreset] = useState("YouTube 1080p");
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
          <span className="font-mono text-[10px] text-fg-muted">~/Movies/...</span>
        </Row>

        <button
          type="button"
          className="mt-auto inline-flex h-9 items-center justify-center gap-1.5 rounded-sm bg-accent px-3 text-[12px] font-medium text-white hover:bg-accent-hover"
        >
          <Download className="size-3.5" />
          Render
        </button>
      </div>

      <div>
        <div className="flex items-center gap-2">
          <SectionHead>Render queue</SectionHead>
          <div className="flex-1" />
          <span className="inline-flex h-[18px] items-center gap-1 rounded-sm border border-hairline bg-panel-2 px-1.5 text-[10px] text-fg-muted">
            <span className="size-[5px] rounded-full bg-success" />
            1 rendering - 2 done
          </span>
        </div>
        <div className="mt-2.5 flex flex-col gap-1.5">
          {RENDER_JOBS.map((job) => (
            <RenderJob key={job.name} job={job} />
          ))}
        </div>
      </div>
    </div>
  );
}

function RenderJob({ job }: { job: RenderJobSpec }) {
  return (
    <div className="rounded-sm border border-hairline bg-panel-2 p-2.5">
      <div className="flex items-center gap-2">
        <Film className="size-3 text-fg-muted" />
        <span className="font-mono text-[11px] font-medium">{job.name}</span>
        <div className="flex-1" />
        <StatusPill status={job.status} />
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
            <span>
              {job.frames} - {job.pct}%
            </span>
            <span>{job.cost} accrued - 1m 14s left</span>
          </div>
        </>
      )}
      {job.status === "done" && (
        <div className="mt-1.5 flex items-center gap-1.5 text-[10.5px]">
          <span className="text-fg-muted">{job.size}</span>
          <div className="flex-1" />
          <button
            type="button"
            className="inline-flex h-[18px] items-center gap-1 rounded-sm border border-hairline bg-panel-2 px-1.5 text-[10px] text-fg-default hover:bg-panel-3"
          >
            Open
          </button>
          <button
            type="button"
            className="inline-flex h-[18px] items-center gap-1 rounded-sm px-1.5 text-[10px] text-fg-muted hover:bg-panel-3 hover:text-fg-default"
          >
            Reveal
          </button>
        </div>
      )}
      {job.status === "failed" && (
        <div className="mt-1.5 font-mono text-[10px] text-danger">{job.err}</div>
      )}
    </div>
  );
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
      className="inline-flex h-5 items-center gap-1 rounded-sm border border-hairline bg-panel-2 px-1.5 text-[10.5px] text-fg-default hover:bg-panel-3"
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
