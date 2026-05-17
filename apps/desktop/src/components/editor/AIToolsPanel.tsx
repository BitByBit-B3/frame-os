import {
  Sparkles,
  Zap,
  Gauge,
  Crop,
  BookmarkPlus,
  Image as ImageIcon,
  Palette,
  Layers,
  Film,
  Music,
  Volume2,
  Mic,
  Globe,
  Captions,
  Type,
  Download,
  Loader2,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

export type AIToolCategory = "Auto" | "Color" | "Generate" | "Audio" | "Captions";

export interface AITool {
  id: string;
  label: string;
  icon: LucideIcon;
  cat: AIToolCategory;
  sub: string;
  accent?: boolean;
}

export const AI_TOOLS: ReadonlyArray<AITool> = [
  { id: "auto-edit", label: "Auto-edit", icon: Sparkles, cat: "Auto", sub: "Build a draft cut from your goal", accent: true },
  { id: "find-hook", label: "Find viral hook", icon: Zap, cat: "Auto", sub: "Score top 60-sec moments" },
  { id: "remove-sil", label: "Remove silences", icon: Gauge, cat: "Auto", sub: "Trim long pauses · keep 200ms" },
  { id: "auto-reframe", label: "Auto-reframe", icon: Crop, cat: "Auto", sub: "Track speakers · output 9:16" },
  { id: "chapter", label: "Chapter markers", icon: BookmarkPlus, cat: "Auto", sub: "Detect topic shifts" },

  { id: "auto-grade", label: "Auto color grade", icon: ImageIcon, cat: "Color", sub: "Lift, gamma, gain · per scene" },
  { id: "match-color", label: "Match from reference", icon: Palette, cat: "Color", sub: "Use an image as target look" },
  { id: "lut-suggest", label: "Suggest LUTs", icon: Layers, cat: "Color", sub: "Top 3 looks for this clip" },

  { id: "gen-broll", label: "Generate b-roll", icon: Film, cat: "Generate", sub: "Veo · 8-sec cinematic" },
  { id: "gen-thumb", label: "Thumbnail studio", icon: ImageIcon, cat: "Generate", sub: "Imagen · 6 variants" },
  { id: "gen-music", label: "Generate music", icon: Music, cat: "Generate", sub: "Lyria · matched to pace" },
  { id: "gen-sfx", label: "Generate SFX", icon: Volume2, cat: "Generate", sub: "Whoosh, pop, ding" },

  { id: "enhance", label: "Enhance speech", icon: Mic, cat: "Audio", sub: "Denoise · dereverb · level" },
  { id: "auto-duck", label: "Auto-duck music", icon: Volume2, cat: "Audio", sub: "Ride music under dialogue" },
  { id: "translate", label: "Translate captions", icon: Globe, cat: "Audio", sub: "40+ languages" },
  { id: "voice-clone", label: "Voice dub", icon: Mic, cat: "Audio", sub: "Clone host · re-read lines" },

  { id: "restyle-cap", label: "Re-style captions", icon: Captions, cat: "Captions", sub: "Submagic · MrBeast · etc" },
  { id: "cut-by-text", label: "Cut by transcript", icon: Type, cat: "Captions", sub: "Delete words → trim clips" },
  { id: "export-srt", label: "Export SRT/VTT", icon: Download, cat: "Captions", sub: "Subtitle file for upload" },
] as const;

const CATEGORIES: ReadonlyArray<AIToolCategory> = [
  "Auto",
  "Color",
  "Generate",
  "Audio",
  "Captions",
];

interface AIToolsPanelProps {
  onPick: (tool: AITool) => void;
  scope?: "all" | AIToolCategory;
  busyId?: string;
}

const LIVE_CATEGORIES: ReadonlySet<AIToolCategory> = new Set(["Auto", "Generate", "Captions"]);

function isComingSoon(tool: AITool): boolean {
  return !LIVE_CATEGORIES.has(tool.cat);
}

export function AIToolsPanel({ onPick, scope = "all", busyId }: AIToolsPanelProps) {
  const tools =
    scope === "all"
      ? AI_TOOLS
      : AI_TOOLS.filter((t) => t.cat === scope);
  const activeCats = CATEGORIES.filter((cat) => tools.some((t) => t.cat === cat));
  return (
    <div className="flex flex-col gap-2">
      {activeCats.map((cat) => (
        <div key={cat}>
          <div className="flex items-center gap-1.5 pb-1">
            <span className="text-[9px] font-semibold uppercase tracking-wider text-fg-subtle">
              {cat}
            </span>
            {!LIVE_CATEGORIES.has(cat) && (
              <span className="rounded-sm bg-panel-2 px-1 text-[8px] font-medium uppercase tracking-wide text-fg-faint">
                soon
              </span>
            )}
          </div>
          <div className="grid grid-cols-2 gap-[3px]">
            {tools
              .filter((t) => t.cat === cat)
              .map((tool) => {
                const Icon = tool.icon;
                const isBusy = busyId === tool.id;
                const soon = isComingSoon(tool);
                const isDisabled = (busyId != null && !isBusy) || soon;
                return (
                  <button
                    key={tool.id}
                    type="button"
                    onClick={() => onPick(tool)}
                    disabled={isBusy || isDisabled}
                    title={soon ? "Coming soon — ask the chat to do this" : undefined}
                    className={cn(
                      "relative flex cursor-pointer items-center gap-1.5 rounded-sm px-2 py-1.5 text-left transition-colors",
                      tool.accent
                        ? "bg-accent-soft text-accent"
                        : "bg-panel-2 hover:bg-panel-3",
                      isBusy && "ring-1 ring-accent",
                      isDisabled && "cursor-not-allowed opacity-50",
                      soon && "grayscale",
                    )}
                  >
                    {isBusy ? (
                      <Loader2
                        className={cn(
                          "size-3 shrink-0 animate-spin",
                          tool.accent ? "text-accent" : "text-fg-muted",
                        )}
                      />
                    ) : (
                      <Icon
                        className={cn(
                          "size-3 shrink-0",
                          tool.accent ? "text-accent" : "text-fg-muted",
                        )}
                      />
                    )}
                    <div className="min-w-0 flex-1">
                      <div
                        className={cn(
                          "flex items-center gap-1 text-[10.5px] font-medium",
                          tool.accent ? "text-accent" : "text-fg-default",
                        )}
                      >
                        <span className="truncate">{tool.label}</span>
                        {soon && (
                          <span className="rounded-sm bg-panel-3 px-1 text-[8px] font-medium uppercase tracking-wide text-fg-faint">
                            soon
                          </span>
                        )}
                      </div>
                      <div className="truncate text-[9px] text-fg-subtle">
                        {tool.sub}
                      </div>
                    </div>
                  </button>
                );
              })}
          </div>
        </div>
      ))}
    </div>
  );
}
