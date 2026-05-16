import { useState } from "react";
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
  type LucideIcon,
} from "lucide-react";
import { AssetsPanel } from "./AssetsPanel";
import { ClipThumb } from "@/components/atoms/ClipThumb";
import { CLIP_PALETTE } from "@/lib/palette";
import { useEditorStore } from "@/stores/editor-store";

export { AssetsPanel };

type BrowserTab = "project" | "generated" | "stock";
type BrowserView = "icon" | "list";

interface GeneratedAsset {
  id: string;
  name: string;
  meta: string;
  duration?: string;
  source: "veo" | "imagen" | "lyria";
  palette: number;
}

const GENERATED_SAMPLES: ReadonlyArray<GeneratedAsset> = [
  {
    id: "veo-1",
    name: "cinematic-desk-01",
    meta: "veo - 8s",
    duration: "0:08",
    source: "veo",
    palette: 0,
  },
  {
    id: "veo-2",
    name: "cinematic-desk-02",
    meta: "veo - 8s",
    duration: "0:08",
    source: "veo",
    palette: 4,
  },
  {
    id: "veo-3",
    name: "neon-city-night",
    meta: "veo - 8s",
    duration: "0:08",
    source: "veo",
    palette: 8,
  },
  {
    id: "veo-4",
    name: "coffee-steam-close",
    meta: "veo - 8s",
    duration: "0:08",
    source: "veo",
    palette: 11,
  },
  {
    id: "imagen-1",
    name: "thumb-hook-A",
    meta: "imagen - 1280x720",
    source: "imagen",
    palette: 3,
  },
  {
    id: "imagen-2",
    name: "thumb-hook-B",
    meta: "imagen - 1280x720",
    source: "imagen",
    palette: 6,
  },
  {
    id: "imagen-3",
    name: "thumb-hook-C",
    meta: "imagen - 1280x720",
    source: "imagen",
    palette: 9,
  },
  {
    id: "lyria-1",
    name: "upbeat-corp",
    meta: "1:30 - 128 bpm",
    duration: "1:30",
    source: "lyria",
    palette: 10,
  },
  {
    id: "lyria-2",
    name: "uplift-soft",
    meta: "1:56 - 92 bpm",
    duration: "1:56",
    source: "lyria",
    palette: 7,
  },
];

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
        {tab === "project" && <AssetsPanel />}
        {tab === "generated" && <GeneratedTab search={search} />}
        {tab === "stock" && <EmptyStock />}
      </div>

      <div className="flex shrink-0 gap-1 border-t border-hairline p-1.5">
        <button
          type="button"
          className="inline-flex h-6 flex-1 items-center justify-center gap-1 rounded-sm border border-hairline bg-panel-2 px-2 text-[11px] hover:bg-panel-3"
        >
          <Upload className="size-2.5" />
          Import
        </button>
        <ImportGenerateButton />
      </div>
    </div>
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
  const q = search.trim().toLowerCase();
  const visible = q
    ? GENERATED_SAMPLES.filter((a) => a.name.toLowerCase().includes(q))
    : GENERATED_SAMPLES;
  const veo = visible.filter((a) => a.source === "veo");
  const imagen = visible.filter((a) => a.source === "imagen");
  const lyria = visible.filter((a) => a.source === "lyria");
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

function AssetTile({ asset, idx }: { asset: GeneratedAsset; idx: number }) {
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
        <ClipThumb
          palette={(asset.palette + idx) % CLIP_PALETTE.length}
          count={4}
          style={{ width: "100%", aspectRatio: "16 / 9" }}
        />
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

function AssetRow({ asset }: { asset: GeneratedAsset }) {
  return (
    <div className="flex items-center gap-1.5 border border-hairline bg-panel-2 p-1 text-[10.5px]">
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
        className="grid size-5 place-items-center rounded-sm text-fg-muted hover:bg-panel-3 hover:text-fg-default"
      >
        <Play className="size-2.5" />
      </button>
    </div>
  );
}

function EmptyStock() {
  return (
    <div className="px-3.5 py-6 text-center">
      <Globe className="mx-auto size-7 text-fg-faint" />
      <div className="mt-2 text-[11px] text-fg-muted">Search Pexels stock footage</div>
      <div className="mt-2.5 flex h-7 items-center gap-1.5 rounded-sm border border-hairline bg-input px-2">
        <Search className="size-3 text-fg-muted" />
        <input
          placeholder="e.g. cinematic city"
          className="h-5 w-full bg-transparent text-[10.5px] outline-none placeholder:text-fg-faint"
        />
      </div>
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
