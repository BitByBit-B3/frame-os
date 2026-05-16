import { useCallback, useRef, useState } from "react";
import {
  Folder,
  Sparkles,
  Globe,
  Search,
  Grid3x3,
  AlignJustify,
  Upload,
  Play,
  Music,
  Image as ImageIcon,
  Film,
  type LucideIcon,
} from "lucide-react";
import { AssetsPanel } from "./AssetsPanel";
import { ClipThumb } from "@/components/atoms/ClipThumb";
import { CLIP_PALETTE } from "@/lib/palette";
import { apiClient } from "@/lib/api";
import { preprocessAsset } from "@/lib/asset-pipeline";
import {
  useEditorStore,
  type Asset,
  type AssetKind,
  type GeneratedSource,
} from "@/stores/editor-store";

export { AssetsPanel };

type BrowserTab = "project" | "generated" | "stock";
type BrowserView = "icon" | "list";

interface GeneratedDisplayAsset {
  id: string;
  name: string;
  meta: string;
  duration?: string;
  source: GeneratedSource;
  paletteIdx: number;
  signedUrl: string;
}

function formatBytes(bytes: number): string {
  if (bytes <= 0) return "0 B";
  const units = ["B", "KB", "MB", "GB"];
  const idx = Math.min(units.length - 1, Math.floor(Math.log(bytes) / Math.log(1024)));
  return `${(bytes / Math.pow(1024, idx)).toFixed(idx === 0 ? 0 : 1)} ${units[idx]}`;
}

function formatDuration(seconds: number | null): string | undefined {
  if (seconds == null || seconds <= 0) return undefined;
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m}:${s.toString().padStart(2, "0")}`;
}

function paletteForId(id: string, salt = 0): number {
  let hash = salt;
  for (let i = 0; i < id.length; i += 1) {
    hash = (hash * 31 + id.charCodeAt(i)) >>> 0;
  }
  return hash % CLIP_PALETTE.length;
}

function inferGeneratedSource(asset: Asset): GeneratedSource | null {
  if (asset.generatedBy) return asset.generatedBy;
  if (asset.origin === "upload") return null;
  if (asset.id.startsWith("gen-img-") || asset.id.startsWith("imagen-")) return "imagen";
  if (asset.id.startsWith("gen-vid-") || asset.id.startsWith("veo-")) return "veo";
  if (asset.id.startsWith("gen-mus-") || asset.id.startsWith("lyria-")) return "lyria";
  if (asset.id.startsWith("gen-")) {
    if (asset.kind === "image") return "imagen";
    if (asset.kind === "video") return "veo";
    if (asset.kind === "audio") return "lyria";
  }
  return null;
}

function toGeneratedDisplay(asset: Asset, source: GeneratedSource, index: number): GeneratedDisplayAsset {
  const duration = formatDuration(asset.durationSeconds);
  const meta =
    source === "imagen"
      ? `imagen . ${formatBytes(asset.sizeBytes)}`
      : source === "veo"
        ? `veo . ${duration ?? formatBytes(asset.sizeBytes)}`
        : `lyria . ${duration ?? formatBytes(asset.sizeBytes)}`;
  return {
    id: asset.id,
    name: asset.filename.replace(/\.[^.]+$/, ""),
    meta,
    duration,
    source,
    paletteIdx: paletteForId(asset.id, index),
    signedUrl: asset.signedUrl,
  };
}

export function AssetBrowser() {
  const [tab, setTab] = useState<BrowserTab>("project");
  const [view, setView] = useState<BrowserView>("icon");
  const [search, setSearch] = useState("");

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="flex h-7 shrink-0 items-center gap-0.5 border-b border-hairline px-1">
        <BrowserTabButton
          icon={Folder}
          label="Project"
          active={tab === "project"}
          onClick={() => setTab("project")}
        />
        <BrowserTabButton
          icon={Sparkles}
          label="Generated"
          active={tab === "generated"}
          onClick={() => setTab("generated")}
        />
        <BrowserTabButton
          icon={Globe}
          label="Stock"
          active={tab === "stock"}
          onClick={() => setTab("stock")}
        />
      </div>

      <div className="flex shrink-0 items-center gap-1.5 border-b border-hairline px-2 py-1.5">
        <div className="flex h-6 flex-1 items-center gap-1.5 rounded-sm border border-hairline bg-input px-2">
          <Search className="size-3 text-fg-muted" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search..."
            className="h-5 w-full bg-transparent text-[10.5px] outline-none placeholder:text-fg-faint"
          />
        </div>
        <div className="flex gap-px">
          <ViewToggle
            icon={Grid3x3}
            label="Icon view"
            active={view === "icon"}
            onClick={() => setView("icon")}
          />
          <ViewToggle
            icon={AlignJustify}
            label="List view"
            active={view === "list"}
            onClick={() => setView("list")}
          />
        </div>
      </div>

      <div className="nle-scroll min-h-0 flex-1">
        {tab === "project" && <AssetsPanel search={search} />}
        {tab === "generated" && <GeneratedTab search={search} />}
        {tab === "stock" && <EmptyStock />}
      </div>

      <div className="flex shrink-0 gap-1 border-t border-hairline p-1.5">
        <ImportButton />
        <ImportGenerateButton />
      </div>
    </div>
  );
}

const IMPORT_IMAGE_EXT_RE = /\.(heic|heif|jpe?g|png|webp|gif|bmp|tiff?|avif)$/i;
const IMPORT_AUDIO_EXT_RE = /\.(mp3|wav|m4a|aac|flac|ogg|opus|wma)$/i;
const IMPORT_VIDEO_EXT_RE = /\.(mp4|mov|m4v|webm|mkv|avi|flv|wmv|mpeg|mpg|3gp)$/i;

function importGuessKindFromFile(file: File): AssetKind {
  if (file.type.startsWith("image/") || IMPORT_IMAGE_EXT_RE.test(file.name)) return "image";
  if (file.type.startsWith("audio/") || IMPORT_AUDIO_EXT_RE.test(file.name)) return "audio";
  return "video";
}

function importFallbackContentType(name: string): string {
  if (IMPORT_IMAGE_EXT_RE.test(name)) return "image/jpeg";
  if (IMPORT_AUDIO_EXT_RE.test(name)) return "audio/mpeg";
  if (IMPORT_VIDEO_EXT_RE.test(name)) return "video/mp4";
  return "application/octet-stream";
}

function ImportButton() {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const addAsset = useEditorStore((s) => s.addAsset);
  const updateAsset = useEditorStore((s) => s.updateAsset);

  const handleFiles = useCallback(
    async (files: FileList | null) => {
      if (!files || files.length === 0) return;
      const projectId = useEditorStore.getState().activeProjectId;
      for (const file of Array.from(files)) {
        const tempId = crypto.randomUUID();
        const guessedKind = importGuessKindFromFile(file);
        const placeholder: Asset = {
          id: tempId,
          filename: file.name,
          sizeBytes: file.size,
          signedUrl: "",
          geminiFileName: null,
          durationSeconds: null,
          contentType: file.type || importFallbackContentType(file.name),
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
        try {
          const result = await apiClient.uploadAsset(file, { projectId });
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
        } catch (err) {
          updateAsset(tempId, {
            status: "failed",
            pipeline: {
              upload: "failed",
              transcript: "idle",
              frames: "idle",
              timeline: "idle",
            },
          });
          console.error("import failed", err);
        }
      }
    },
    [addAsset, updateAsset],
  );

  return (
    <>
      <input
        ref={inputRef}
        type="file"
        accept="video/*,image/*,audio/*"
        multiple
        hidden
        onChange={(e) => {
          void handleFiles(e.target.files);
          e.target.value = "";
        }}
      />
      <button
        type="button"
        onClick={() => inputRef.current?.click()}
        className="inline-flex h-6 flex-1 items-center justify-center gap-1 rounded-sm bg-panel-2 px-2 text-[11px] hover:bg-panel-3"
      >
        <Upload className="size-2.5" />
        Import
      </button>
    </>
  );
}

function ImportGenerateButton() {
  const setCurrentView = useEditorStore((s) => s.setCurrentView);
  return (
    <button
      type="button"
      onClick={() => setCurrentView("broll-studio")}
      className="inline-flex h-6 flex-1 items-center justify-center gap-1 rounded-sm bg-accent px-2 text-[11px] font-medium text-white hover:bg-accent-hover"
    >
      <Sparkles className="size-2.5" />
      Generate
    </button>
  );
}

function GeneratedTab({ search }: { search: string }) {
  const assets = useEditorStore((s) => s.assets);
  const setCurrentView = useEditorStore((s) => s.setCurrentView);

  const generated: GeneratedDisplayAsset[] = [];
  assets.forEach((asset, i) => {
    const src = inferGeneratedSource(asset);
    if (src) generated.push(toGeneratedDisplay(asset, src, i));
  });

  const q = search.trim().toLowerCase();
  const visible = q
    ? generated.filter((a) => a.name.toLowerCase().includes(q))
    : generated;

  const veo = visible.filter((a) => a.source === "veo");
  const imagen = visible.filter((a) => a.source === "imagen");
  const lyria = visible.filter((a) => a.source === "lyria");

  if (generated.length === 0) {
    return (
      <div className="flex flex-col items-center gap-2 px-3.5 py-8 text-center">
        <Sparkles className="size-7 text-fg-faint" />
        <div className="text-[11px] text-fg-muted">No generated assets yet</div>
        <div className="text-[10px] text-fg-subtle">
          Run B-roll Studio or Thumbnail Studio to populate this tab
        </div>
        <div className="mt-1 flex gap-1.5">
          <button
            type="button"
            onClick={() => setCurrentView("broll-studio")}
            className="inline-flex h-6 items-center gap-1 rounded-sm bg-accent-soft px-2 text-[10.5px] text-accent hover:bg-accent hover:text-white"
          >
            <Film className="size-2.5" />
            B-roll Studio
          </button>
          <button
            type="button"
            onClick={() => setCurrentView("thumbnail-studio")}
            className="inline-flex h-6 items-center gap-1 rounded-sm bg-panel-2 px-2 text-[10.5px] text-fg-default hover:bg-panel-3"
          >
            <ImageIcon className="size-2.5" />
            Thumbnails
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col py-1.5">
      {veo.length > 0 && (
        <div>
          <SectionHead>Veo - b-roll - {veo.length}</SectionHead>
          <div className="grid grid-cols-2 gap-1 px-2">
            {veo.map((a, i) => (
              <AssetTile key={a.id} asset={a} idx={i + 2} />
            ))}
          </div>
        </div>
      )}
      {imagen.length > 0 && (
        <div className="mt-1.5">
          <SectionHead>Imagen - {imagen.length}</SectionHead>
          <div className="grid grid-cols-2 gap-1 px-2">
            {imagen.map((a, i) => (
              <AssetTile key={a.id} asset={a} idx={i + 4} />
            ))}
          </div>
        </div>
      )}
      {lyria.length > 0 && (
        <div className="mt-1.5">
          <SectionHead>Lyria - music - {lyria.length}</SectionHead>
          <div className="flex flex-col gap-[3px] px-2 pb-2">
            {lyria.map((a) => (
              <AssetRow key={a.id} asset={a} />
            ))}
          </div>
        </div>
      )}
      {visible.length === 0 && (
        <div className="px-3 py-6 text-center text-[10.5px] text-fg-muted">
          no generated assets match search
        </div>
      )}
    </div>
  );
}

function AssetTile({ asset, idx }: { asset: GeneratedDisplayAsset; idx: number }) {
  const [hover, setHover] = useState(false);
  const [scrub, setScrub] = useState(0);
  return (
    <div
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => {
        setHover(false);
        setScrub(0);
      }}
      onMouseMove={(e) => {
        const r = e.currentTarget.getBoundingClientRect();
        setScrub((e.clientX - r.left) / r.width);
      }}
      className="cursor-grab"
    >
      <div className="relative overflow-hidden">
        {asset.source === "imagen" && asset.signedUrl ? (
          <img
            src={asset.signedUrl}
            alt={asset.name}
            className="h-full w-full"
            style={{ width: "100%", aspectRatio: "16 / 9", objectFit: "cover" }}
          />
        ) : (
          <ClipThumb
            palette={(asset.paletteIdx + idx) % CLIP_PALETTE.length}
            count={4}
            style={{ width: "100%", aspectRatio: "16 / 9" }}
          />
        )}
        {hover && (
          <div
            className="pointer-events-none absolute top-0 bottom-0 w-px"
            style={{
              left: `${scrub * 100}%`,
              background: "rgba(255,255,255,0.7)",
            }}
          />
        )}
        <div className="absolute left-1 top-1 flex gap-1">
          {asset.source !== "lyria" && (
            <span
              className="h-3.5 rounded-sm px-1 text-[8px]"
              style={{
                background: "rgba(168,120,255,0.18)",
                color: "var(--gen)",
                lineHeight: "14px",
              }}
            >
              {asset.source}
            </span>
          )}
        </div>
        {asset.duration && (
          <div
            className="absolute bottom-0.5 right-1 px-1 font-mono text-[8.5px] text-white"
            style={{ background: "rgba(0,0,0,0.65)" }}
          >
            {asset.duration}
          </div>
        )}
      </div>
      <div className="mt-1 truncate font-mono text-[10.5px] font-medium text-fg-default">
        {asset.name}
      </div>
      <div className="font-mono text-[9px] text-fg-subtle">{asset.meta}</div>
    </div>
  );
}

function AssetRow({ asset }: { asset: GeneratedDisplayAsset }) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [playing, setPlaying] = useState(false);

  function togglePreview() {
    if (!asset.signedUrl) return;
    if (!audioRef.current) {
      audioRef.current = new Audio(asset.signedUrl);
      audioRef.current.addEventListener("ended", () => setPlaying(false));
    }
    if (playing) {
      audioRef.current.pause();
      setPlaying(false);
    } else {
      void audioRef.current.play();
      setPlaying(true);
    }
  }

  return (
    <div className="flex items-center gap-1.5 bg-panel-2 p-1 text-[10.5px]">
      <div
        className="grid size-6 shrink-0 place-items-center"
        style={{ background: "#1c2840", color: "var(--accent)" }}
      >
        <Music className="size-3" />
      </div>
      <div className="min-w-0 flex-1">
        <div className="truncate font-mono font-medium text-fg-strong">{asset.name}</div>
        <div className="font-mono text-[9px] text-fg-muted">{asset.meta}</div>
      </div>
      <button
        type="button"
        onClick={togglePreview}
        title={playing ? "Pause preview" : "Play preview"}
        className="grid size-5 place-items-center rounded-sm text-fg-muted hover:bg-panel-3 hover:text-fg-default"
      >
        <Play className="size-2.5" />
      </button>
    </div>
  );
}

function EmptyStock() {
  const [query, setQuery] = useState("");
  const [notice, setNotice] = useState<string | null>(null);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = query.trim();
    if (!trimmed) return;
    setNotice(`Stock search is coming soon. Saved query: "${trimmed}"`);
  }

  return (
    <div className="px-3.5 py-6 text-center">
      <Globe className="mx-auto size-7 text-fg-faint" />
      <div className="mt-2 text-[11px] text-fg-muted">Search Pexels stock footage</div>
      <form
        onSubmit={handleSubmit}
        className="mt-2.5 flex h-7 items-center gap-1.5 rounded-sm border border-hairline bg-input px-2 focus-within:border-accent"
      >
        <Search className="size-3 text-fg-muted" />
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="e.g. cinematic city"
          className="h-5 w-full bg-transparent text-[10.5px] outline-none placeholder:text-fg-faint"
        />
      </form>
      {notice && (
        <div className="mt-2 text-[10px] text-fg-subtle">{notice}</div>
      )}
    </div>
  );
}

function BrowserTabButton({
  icon: Icon,
  label,
  active,
  onClick,
}: {
  icon: LucideIcon;
  label: string;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`inline-flex h-[22px] items-center gap-1 rounded-sm px-2 text-[10.5px] ${active ? "bg-panel-3 text-fg-strong" : "text-fg-muted hover:text-fg-default"}`}
    >
      <Icon className="size-3" />
      {label}
    </button>
  );
}

function ViewToggle({
  icon: Icon,
  label,
  active,
  onClick,
}: {
  icon: LucideIcon;
  label: string;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      title={label}
      className={`grid size-5 place-items-center rounded-sm transition-colors ${active ? "bg-panel-3 text-fg-strong" : "text-fg-muted hover:bg-panel-3 hover:text-fg-default"}`}
    >
      <Icon className="size-3" />
    </button>
  );
}

function SectionHead({ children }: { children: React.ReactNode }) {
  return (
    <div className="px-2 pt-1.5 pb-1 text-[9px] font-semibold uppercase tracking-wider text-fg-subtle">
      {children}
    </div>
  );
}
