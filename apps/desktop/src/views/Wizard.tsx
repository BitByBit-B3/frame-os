import { useCallback, useEffect, useRef, useState } from "react";
import {
  Upload,
  Sparkles,
  X,
  Film,
  ChevronLeft,
  Loader2,
  CircleAlert,
} from "lucide-react";
import { useDropzone, type FileRejection } from "react-dropzone";
import { Chip } from "@/components/atoms/Chip";
import { apiClient } from "@/lib/api";
import { preprocessAsset } from "@/lib/asset-pipeline";
import {
  useEditorStore,
  type Asset,
  type AssetKind,
  type Project,
} from "@/stores/editor-store";
import { cn } from "@/lib/utils";

type WizardStep = "drop" | "goal" | "analyze";

const IMAGE_EXT_RE = /\.(heic|heif|jpe?g|png|webp|gif|bmp|tiff?|avif)$/i;
const AUDIO_EXT_RE = /\.(mp3|wav|m4a|aac|flac|ogg|opus|wma)$/i;
const VIDEO_EXT_RE = /\.(mp4|mov|m4v|webm|mkv|avi|flv|wmv|mpeg|mpg|3gp)$/i;

function guessKindFromFile(file: File): AssetKind {
  if (file.type.startsWith("image/") || IMAGE_EXT_RE.test(file.name)) return "image";
  if (file.type.startsWith("audio/") || AUDIO_EXT_RE.test(file.name)) return "audio";
  return "video";
}

function fallbackContentType(name: string): string {
  if (IMAGE_EXT_RE.test(name)) return "image/jpeg";
  if (AUDIO_EXT_RE.test(name)) return "audio/mpeg";
  if (VIDEO_EXT_RE.test(name)) return "video/mp4";
  return "application/octet-stream";
}

const GOAL_CHIPS = [
  "60-sec viral hook",
  "5-min YouTube cut",
  "3 short-form clips",
  "Podcast highlights",
  "Just edit manually",
];

export function Wizard() {
  const [step, setStep] = useState<WizardStep>("drop");
  const [file, setFile] = useState<File | null>(null);
  const [goal, setGoal] = useState<string>("5-min YouTube cut");
  const [freeform, setFreeform] = useState("");
  const [dropError, setDropError] = useState<string | null>(null);
  const setCurrentView = useEditorStore((s) => s.setCurrentView);
  const addProject = useEditorStore((s) => s.addProject);
  const setActiveProject = useEditorStore((s) => s.setActiveProject);
  const setProject = useEditorStore((s) => s.setProject);
  const addAsset = useEditorStore((s) => s.addAsset);
  const updateAsset = useEditorStore((s) => s.updateAsset);

  const onDrop = useCallback((accepted: File[]) => {
    const first = accepted[0];
    if (first) {
      setDropError(null);
      setFile(first);
      setStep("goal");
    }
  }, []);

  const onDropRejected = useCallback((rejections: FileRejection[]) => {
    const first = rejections[0];
    const reason = first?.errors[0]?.message ?? "file rejected";
    setDropError(`${first?.file.name ?? "file"}: ${reason}`);
  }, []);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    onDropRejected,
    multiple: false,
    accept: {
      "video/*": [],
      "image/*": [".heic", ".heif", ".HEIC", ".HEIF"],
      "audio/*": [],
    },
  });

  const handleSample = useCallback(() => {
    setFile(null);
    setStep("goal");
  }, []);

  const completeAnalysis = useCallback(async () => {
    const name = (file?.name ?? `untitled-${Date.now()}`).replace(/\.[^.]+$/, "");
    const targetAspect = goal.includes("short") || goal.includes("viral") ? "9:16" : "16:9";
    let projectId: string | null = null;
    try {
      const created = await apiClient.createProject({ name, targetAspect });
      const project: Project = {
        id: created.id,
        name: created.name,
        createdAt: created.createdAt,
        updatedAt: created.updatedAt,
        targetAspect: created.targetAspect,
        durationSeconds: created.durationSeconds,
        assetCount: created.assetCount ?? 0,
      };
      addProject(project);
      setActiveProject(project.id);
      setProject(project);
      projectId = project.id;
    } catch {
      const fallback: Project = {
        id: crypto.randomUUID(),
        name,
        createdAt: Date.now(),
        updatedAt: Date.now(),
        targetAspect,
        durationSeconds: null,
        assetCount: 0,
      };
      addProject(fallback);
      setActiveProject(fallback.id);
      setProject(fallback);
      projectId = fallback.id;
    }
    if (file) {
      const tempId = crypto.randomUUID();
      const guessedKind = guessKindFromFile(file);
      const placeholder: Asset = {
        id: tempId,
        filename: file.name,
        sizeBytes: file.size,
        signedUrl: "",
        geminiFileName: null,
        durationSeconds: null,
        contentType: file.type || fallbackContentType(file.name),
        kind: guessedKind,
        status: "uploading",
        pipeline: {
          upload: "running",
          transcript: "idle",
          frames: "idle",
          timeline: "idle",
        },
      };
      addAsset(placeholder);
      apiClient
        .uploadAsset(file, { projectId })
        .then((result) => {
          updateAsset(tempId, {
            id: result.asset_id,
            filename: result.filename,
            sizeBytes: result.size_bytes,
            signedUrl: result.signed_url,
            geminiFileName: result.gemini_file_name,
            durationSeconds: result.duration_seconds,
            contentType: result.content_type,
            kind: result.kind,
            status: "processing",
            pipeline: {
              upload: "ok",
              transcript: "idle",
              frames: "idle",
              timeline: "idle",
            },
          });
          void preprocessAsset(result.asset_id);
        })
        .catch(() => {
          updateAsset(tempId, {
            status: "failed",
            pipeline: {
              upload: "failed",
              transcript: "idle",
              frames: "idle",
              timeline: "idle",
            },
          });
        });
    }
    setCurrentView("editor");
  }, [
    file,
    goal,
    addProject,
    setActiveProject,
    setProject,
    setCurrentView,
    addAsset,
    updateAsset,
  ]);

  const goalDescription = freeform.trim().length > 0 ? freeform.trim() : goal;

  return (
    <div className="flex h-screen w-screen flex-col bg-canvas text-fg-default">
      <header className="flex h-9 shrink-0 items-center gap-2.5 border-b border-hairline bg-toolbar px-2.5 text-[11px]">
        <button
          type="button"
          onClick={() => setCurrentView("splash")}
          className="flex h-6 items-center gap-1 rounded-sm px-1.5 text-fg-muted transition-colors hover:bg-panel-3 hover:text-fg-strong"
        >
          <ChevronLeft className="size-3" />
          <span>Cancel</span>
        </button>
        <div className="ml-1 flex min-w-0 items-center gap-1.5 text-fg-muted">
          <div className="grid size-[18px] place-items-center rounded-sm bg-accent text-[10px] font-bold text-white">
            F
          </div>
          <span className="truncate">New project</span>
        </div>
        <div className="flex-1" />
        <button
          type="button"
          onClick={() => setCurrentView("splash")}
          className="flex h-6 items-center gap-1 rounded-sm px-1.5 text-fg-muted transition-colors hover:bg-panel-3 hover:text-fg-strong"
        >
          <X className="size-3" />
        </button>
      </header>

      <main className="grid min-h-0 flex-1 place-items-center px-6 py-6">
        {step === "drop" && (
          <WizardDrop
            getRootProps={getRootProps}
            getInputProps={getInputProps}
            isDragActive={isDragActive}
            onSample={handleSample}
            error={dropError}
          />
        )}
        {step === "goal" && (
          <WizardGoal
            file={file}
            goal={goal}
            setGoal={setGoal}
            freeform={freeform}
            setFreeform={setFreeform}
            onBack={() => setStep("drop")}
            onStart={() => setStep("analyze")}
            description={goalDescription}
          />
        )}
        {step === "analyze" && <WizardAnalyze onComplete={completeAnalysis} />}
      </main>

      <WizardSteps active={step} />
    </div>
  );
}

interface WizardDropProps {
  getRootProps: ReturnType<typeof useDropzone>["getRootProps"];
  getInputProps: ReturnType<typeof useDropzone>["getInputProps"];
  isDragActive: boolean;
  onSample: () => void;
  error: string | null;
}

function WizardDrop({
  getRootProps,
  getInputProps,
  isDragActive,
  onSample,
  error,
}: WizardDropProps) {
  return (
    <div className="flex w-[500px] flex-col gap-3.5 text-center">
      <h1 className="text-[20px] font-bold tracking-tight text-fg-strong">
        Drop a video, image, or audio
      </h1>
      <p className="text-[12px] text-fg-muted">
        FrameOS analyzes the full source — chapters, transcript, retention.
      </p>
      <div
        {...getRootProps()}
        className={cn(
          "flex flex-col items-center gap-2.5 border-2 border-dashed px-6 py-14 transition-colors",
          isDragActive
            ? "border-accent-hover bg-[rgba(74,158,255,0.24)]"
            : "border-accent bg-accent-soft",
        )}
      >
        <input {...getInputProps()} />
        <Upload className="size-7 text-accent" />
        <div className="text-[13px] font-semibold text-fg-strong">
          {isDragActive ? "Drop to begin" : "Drop any media file"}
        </div>
        <div className="font-mono text-[10px] text-fg-muted">
          MP4 · MOV · MKV · WebM · HEIC · PNG · JPG · MP3 · WAV
        </div>
        <div className="mt-1 flex gap-1.5">
          <label className="inline-flex h-5 cursor-pointer items-center gap-1 rounded-sm bg-panel-2 px-2 text-[10.5px] text-fg-default transition-colors hover:bg-panel-3">
            Pick a file
          </label>
          <button
            type="button"
            onClick={(event) => {
              event.stopPropagation();
              onSample();
            }}
            className="inline-flex h-5 items-center gap-1 rounded-sm bg-accent px-2 text-[10.5px] font-medium text-white transition-colors hover:bg-accent-hover"
          >
            Use sample
          </button>
        </div>
      </div>
      {error && (
        <div className="flex items-center gap-1.5 rounded-sm border border-danger/40 bg-[rgba(225,96,96,0.12)] px-3 py-2 text-[11px] text-danger">
          <CircleAlert className="size-3" />
          <span>{error}</span>
        </div>
      )}
    </div>
  );
}

interface WizardGoalProps {
  file: File | null;
  goal: string;
  setGoal: (next: string) => void;
  freeform: string;
  setFreeform: (next: string) => void;
  onBack: () => void;
  onStart: () => void;
  description: string;
}

function WizardGoal({
  file,
  goal,
  setGoal,
  freeform,
  setFreeform,
  onBack,
  onStart,
  description,
}: WizardGoalProps) {
  return (
    <div className="flex w-[500px] flex-col gap-3">
      <div>
        <div className="text-[9.5px] font-semibold uppercase tracking-wider text-fg-subtle">
          Step 2 of 3
        </div>
        <h1 className="mt-0.5 text-[20px] font-bold tracking-tight text-fg-strong">
          What are you trying to make?
        </h1>
        <p className="mt-0.5 text-[11.5px] text-fg-muted">
          Feeds into auto-edit. Skip for an empty timeline.
        </p>
      </div>
      <div className="flex flex-wrap gap-1">
        {GOAL_CHIPS.map((chip) => (
          <Chip key={chip} active={goal === chip} onClick={() => setGoal(chip)}>
            {chip}
          </Chip>
        ))}
      </div>
      <textarea
        rows={3}
        value={freeform}
        onChange={(event) => setFreeform(event.target.value)}
        placeholder="or type your own goal"
        className="w-full resize-none border border-hairline bg-input px-2.5 py-2 text-[12px] text-fg-default outline-none placeholder:text-fg-subtle focus:border-accent"
      />
      <div className="flex items-center gap-2 rounded-sm bg-panel px-2.5 py-2 text-[11px] text-fg-muted">
        <Film className="size-3 text-fg-muted" />
        <span>
          <span className="font-mono text-fg-strong">
            {file?.name ?? "no file selected"}
          </span>
          {file && (
            <>
              {" · "}
              <span>{`${(file.size / (1024 * 1024)).toFixed(1)} MB`}</span>
            </>
          )}
        </span>
      </div>
      <div className="text-[10.5px] text-fg-subtle">
        Goal: <span className="text-fg-muted">{description}</span>
      </div>
      <div className="flex justify-end gap-1.5">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex h-6 items-center gap-1 rounded-sm bg-panel-2 px-2.5 text-[11px] text-fg-default transition-colors hover:bg-panel-3"
        >
          Back
        </button>
        <button
          type="button"
          onClick={onStart}
          className="inline-flex h-6 items-center gap-1 rounded-sm bg-accent px-2.5 text-[11px] font-medium text-white transition-colors hover:bg-accent-hover"
        >
          <Sparkles className="size-3" />
          Start
        </button>
      </div>
    </div>
  );
}

interface WizardAnalyzeProps {
  onComplete: () => void;
}

function WizardAnalyze({ onComplete }: WizardAnalyzeProps) {
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const completedRef = useRef(false);
  const provider = useEditorStore((s) => s.provider);

  useEffect(() => {
    const interval = window.setInterval(() => {
      setProgress((prev) => Math.min(100, prev + 4));
    }, 200);
    return () => window.clearInterval(interval);
  }, []);

  useEffect(() => {
    if (progress >= 100 && !completedRef.current) {
      completedRef.current = true;
      const id = window.setTimeout(() => {
        try {
          onComplete();
        } catch (err) {
          setError(err instanceof Error ? err.message : "Failed to create project");
        }
      }, 600);
      return () => window.clearTimeout(id);
    }
    return undefined;
  }, [progress, onComplete]);

  return (
    <div className="flex w-[500px] flex-col gap-4 text-center">
      <h1 className="text-[20px] font-bold tracking-tight text-fg-strong">
        {provider === "gemini" ? "Gemini is watching your footage" : "Local model is watching your footage"}
      </h1>
      <div className="h-1 overflow-hidden rounded-full bg-panel-2">
        <div
          style={{ width: `${progress}%` }}
          className="h-full bg-accent transition-all duration-200"
        />
      </div>
      <div className="flex justify-between font-mono text-[10.5px] text-fg-muted">
        <span>{progress >= 100 ? "Done" : "Building timeline"}</span>
        <span>
          {progress}%{progress < 100 ? ` · ~${Math.max(1, Math.round((100 - progress) / 4 / 5))}s` : ""}
        </span>
      </div>
      <div className="flex flex-col gap-1 rounded-sm bg-panel px-3.5 py-3 text-left font-mono text-[10.5px]">
        <div className="mb-1 text-[9px] font-semibold uppercase tracking-wider text-fg-subtle">
          Live insights
        </div>
        <div className="flex items-center gap-1.5 text-fg-muted">
          <Loader2 className="size-2.5 animate-spin" />
          <span>Analyzing your footage...</span>
        </div>
      </div>
      {error && (
        <div className="flex items-center gap-1.5 rounded-sm border border-danger/40 bg-[rgba(225,96,96,0.12)] px-3 py-2 text-[11px] text-danger">
          <CircleAlert className="size-3" />
          <span>{error}</span>
        </div>
      )}
    </div>
  );
}

interface WizardStepsProps {
  active: WizardStep;
}

const STEP_LABELS: ReadonlyArray<{ id: WizardStep; label: string }> = [
  { id: "drop", label: "Drop" },
  { id: "goal", label: "Goal" },
  { id: "analyze", label: "Analyze" },
];

function WizardSteps({ active }: WizardStepsProps) {
  const activeIndex = STEP_LABELS.findIndex((s) => s.id === active);
  return (
    <footer className="flex items-center justify-center gap-3.5 border-t border-hairline bg-toolbar px-0 py-3.5">
      {STEP_LABELS.map((step, index) => {
        const reached = index <= activeIndex;
        return (
          <div key={step.id} className="flex items-center gap-1.5">
            <div
              className={cn(
                "grid size-4 place-items-center font-mono text-[9px] font-bold",
                reached ? "bg-accent text-white" : "bg-panel-3 text-fg-subtle",
              )}
            >
              {index + 1}
            </div>
            <span
              className={cn(
                "text-[10.5px]",
                index === activeIndex ? "text-fg-strong" : "text-fg-subtle",
              )}
            >
              {step.label}
            </span>
            {index < STEP_LABELS.length - 1 && (
              <span className="ml-3.5 h-px w-6 bg-hairline" />
            )}
          </div>
        );
      })}
    </footer>
  );
}
