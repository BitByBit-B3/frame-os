import { useEffect, useMemo, useState } from "react";
import {
  Search,
  Scissors,
  MapPin,
  Sparkles,
  Download,
  Trash2,
  Undo2,
  Redo2,
  MessageSquare,
  Image as ImageIcon,
  Captions,
  Film,
  Diff,
  type LucideIcon,
} from "lucide-react";
import { Kbd } from "@/components/atoms/Kbd";
import { useEditorStore, type RecentActionIcon } from "@/stores/editor-store";

interface PaletteItem {
  id: string;
  icon: LucideIcon;
  label: string;
  shortcut?: string;
  action?: () => void;
}

interface PaletteSection {
  id: string;
  label: string;
  items: PaletteItem[];
}

const RECENT_ICON_MAP: Record<RecentActionIcon, LucideIcon> = {
  scissors: Scissors,
  marker: MapPin,
  sparkles: Sparkles,
  download: Download,
  trash: Trash2,
  undo: Undo2,
  redo: Redo2,
  chat: MessageSquare,
};

export function CommandPalette() {
  const open = useEditorStore((s) => s.commandPaletteOpen);
  const closeCommandPalette = useEditorStore((s) => s.closeCommandPalette);
  const setCurrentView = useEditorStore((s) => s.setCurrentView);
  const setWorkspace = useEditorStore((s) => s.setWorkspace);
  const deleteClip = useEditorStore((s) => s.deleteClip);
  const recentActions = useEditorStore((s) => s.recentActions);
  const pushRecentAction = useEditorStore((s) => s.pushRecentAction);
  const provider = useEditorStore((s) => s.provider);
  const [query, setQuery] = useState("");
  const [activeIdx, setActiveIdx] = useState(0);

  const sections = useMemo<PaletteSection[]>(() => {
    const list: PaletteSection[] = [];
    if (recentActions.length > 0) {
      list.push({
        id: "recent",
        label: "Recent",
        items: recentActions.map((a) => ({
          id: `recent-${a.id}`,
          icon: RECENT_ICON_MAP[a.icon] ?? Sparkles,
          label: a.label,
          shortcut: a.shortcut,
        })),
      });
    }
    list.push(
      {
        id: "suggested",
        label: "Suggested",
        items: [
          {
            id: "suggested-autoedit",
            icon: Sparkles,
            label: "Auto-edit with saved goal",
            shortcut: "Cmd+Shift+E",
            action: () =>
              pushRecentAction({
                id: "auto-edit",
                label: "Auto-edit with saved goal",
                icon: "sparkles",
                shortcut: "Cmd+Shift+E",
              }),
          },
          {
            id: "suggested-export",
            icon: Download,
            label: "Export current timeline",
            shortcut: "Cmd+E",
            action: () => {
              setWorkspace("deliver");
              setCurrentView("editor");
              pushRecentAction({
                id: "export",
                label: "Export current timeline",
                icon: "download",
                shortcut: "Cmd+E",
              });
            },
          },
        ],
      },
      {
        id: "actions",
        label: "Actions",
        items: [
          {
            id: "act-split",
            icon: Scissors,
            label: "Split at playhead",
            shortcut: "Cmd+K",
            action: () =>
              pushRecentAction({
                id: "split",
                label: "Split at playhead",
                icon: "scissors",
                shortcut: "Cmd+K",
              }),
          },
          {
            id: "act-delete",
            icon: Trash2,
            label: "Delete selection",
            shortcut: "Del",
            action: () => {
              const id = useEditorStore.getState().selectedClipId;
              if (id) deleteClip(id);
              pushRecentAction({
                id: "delete",
                label: "Delete selection",
                icon: "trash",
                shortcut: "Del",
              });
            },
          },
          {
            id: "act-ripple",
            icon: Diff,
            label: "Ripple delete",
            shortcut: "Shift+Del",
            action: () =>
              pushRecentAction({
                id: "ripple",
                label: "Ripple delete",
                icon: "trash",
                shortcut: "Shift+Del",
              }),
          },
          {
            id: "act-undo",
            icon: Undo2,
            label: "Undo",
            shortcut: "Cmd+Z",
            action: () =>
              pushRecentAction({
                id: "undo",
                label: "Undo",
                icon: "undo",
                shortcut: "Cmd+Z",
              }),
          },
          {
            id: "act-redo",
            icon: Redo2,
            label: "Redo",
            shortcut: "Cmd+Shift+Z",
            action: () =>
              pushRecentAction({
                id: "redo",
                label: "Redo",
                icon: "redo",
                shortcut: "Cmd+Shift+Z",
              }),
          },
        ],
      },
      {
        id: "nav",
        label: "Navigation",
        items: [
          {
            id: "nav-chat",
            icon: MessageSquare,
            label: "Focus chat",
            shortcut: "Cmd+/",
            action: () =>
              pushRecentAction({
                id: "focus-chat",
                label: "Focus chat",
                icon: "chat",
                shortcut: "Cmd+/",
              }),
          },
          {
            id: "nav-edit",
            icon: Scissors,
            label: "Switch to Edit mode",
            shortcut: "Cmd+1",
            action: () => {
              setWorkspace("edit");
              setCurrentView("editor");
            },
          },
          {
            id: "nav-color",
            icon: ImageIcon,
            label: "Switch to Color mode",
            shortcut: "Cmd+2",
            action: () => {
              setWorkspace("color");
              setCurrentView("editor");
            },
          },
          {
            id: "nav-captions",
            icon: Captions,
            label: "Switch to Captions mode",
            shortcut: "Cmd+3",
            action: () => {
              setWorkspace("captions");
              setCurrentView("editor");
            },
          },
          {
            id: "nav-audio",
            icon: MessageSquare,
            label: "Switch to Audio mode",
            shortcut: "Cmd+4",
            action: () => {
              setWorkspace("audio");
              setCurrentView("editor");
            },
          },
          {
            id: "nav-deliver",
            icon: Download,
            label: "Switch to Deliver mode",
            shortcut: "Cmd+5",
            action: () => {
              setWorkspace("deliver");
              setCurrentView("editor");
            },
          },
          {
            id: "nav-thumb",
            icon: ImageIcon,
            label: "Open Thumbnail Studio",
            action: () => setCurrentView("thumbnail-studio"),
          },
          {
            id: "nav-broll",
            icon: Film,
            label: "Open B-roll Studio",
            action: () => setCurrentView("broll-studio"),
          },
        ],
      },
    );
    return list;
  }, [recentActions, setCurrentView, setWorkspace, deleteClip, pushRecentAction]);

  const flatItems = useMemo(() => {
    const q = query.trim().toLowerCase();
    const all: { section: PaletteSection; item: PaletteItem }[] = [];
    for (const section of sections) {
      for (const item of section.items) {
        if (!q || item.label.toLowerCase().includes(q)) {
          all.push({ section, item });
        }
      }
    }
    return all;
  }, [sections, query]);

  useEffect(() => {
    if (!open) return;
    setQuery("");
    setActiveIdx(0);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const handler = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        closeCommandPalette();
      } else if (event.key === "ArrowDown") {
        event.preventDefault();
        setActiveIdx((idx) => Math.min(flatItems.length - 1, idx + 1));
      } else if (event.key === "ArrowUp") {
        event.preventDefault();
        setActiveIdx((idx) => Math.max(0, idx - 1));
      } else if (event.key === "Enter") {
        event.preventDefault();
        const target = flatItems[activeIdx];
        if (target?.item) {
          if (target.item.action) target.item.action();
          closeCommandPalette();
        }
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [open, flatItems, activeIdx, closeCommandPalette]);

  if (!open) return null;

  let runningIndex = 0;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center pt-[70px]"
      style={{
        background: "var(--bg-overlay)",
        backdropFilter: "blur(6px)",
      }}
      onClick={closeCommandPalette}
    >
      <div
        className="w-[560px] overflow-hidden rounded-md border border-border bg-panel"
        style={{ boxShadow: "0 24px 64px rgba(0,0,0,0.6)" }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-2 border-b border-hairline px-3.5 py-2.5">
          <Search className="size-3.5 text-fg-muted" />
          <input
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setActiveIdx(0);
            }}
            placeholder="Type a command or search..."
            className="flex-1 bg-transparent text-[13px] outline-none placeholder:text-fg-faint"
            autoFocus
          />
          <Kbd>Esc</Kbd>
        </div>

        <div className="nle-scroll py-1" style={{ maxHeight: 420 }}>
          {sections.map((section) => {
            const sectionItems = section.items.filter((it) =>
              !query.trim()
                ? true
                : it.label.toLowerCase().includes(query.trim().toLowerCase()),
            );
            if (sectionItems.length === 0) return null;
            return (
              <div key={section.id}>
                <div className="px-3.5 pb-0.5 pt-1.5 text-[9px] font-semibold uppercase tracking-wider text-fg-subtle">
                  {section.label}
                </div>
                {sectionItems.map((item) => {
                  const idx = runningIndex++;
                  const isActive = idx === activeIdx;
                  const Icon = item.icon;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onMouseEnter={() => setActiveIdx(idx)}
                      onClick={() => {
                        if (item.action) item.action();
                        closeCommandPalette();
                      }}
                      className="flex w-full items-center gap-2.5 px-3.5 py-1.5 text-left text-[12.5px]"
                      style={{
                        background: isActive ? "var(--bg-panel-2)" : "transparent",
                        color: "var(--fg-default)",
                      }}
                    >
                      <Icon
                        className="size-3.5"
                        style={{
                          color: isActive ? "var(--accent)" : "var(--fg-muted)",
                        }}
                      />
                      <span className="flex-1">{item.label}</span>
                      {item.shortcut && (
                        <span className="flex gap-0.5">
                          {item.shortcut.split("+").map((k, j) => (
                            <Kbd key={j}>{k}</Kbd>
                          ))}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            );
          })}
        </div>

        <div className="flex items-center gap-3 border-t border-hairline bg-toolbar px-3.5 py-1.5 font-mono text-[9.5px] text-fg-subtle">
          <span className="inline-flex items-center gap-1">
            <Kbd>{"↑"}</Kbd>
            <Kbd>{"↓"}</Kbd>
            nav
          </span>
          <span className="inline-flex items-center gap-1">
            <Kbd>{"↵"}</Kbd>
            select
          </span>
          <span className="inline-flex items-center gap-1">
            <Kbd>Esc</Kbd>
            close
          </span>
          <div className="flex-1" />
          <span>{provider === "gemini" ? "Powered by Gemini" : "Powered by local Ollama"}</span>
        </div>
      </div>
    </div>
  );
}
