import { useEffect, useRef, useState } from "react";
import {
  ArrowUp,
  Loader2,
  Wrench,
  Brain,
  Scissors,
  Type,
  Users,
  Sparkles,
  Paperclip,
  Mic,
  Pin,
  X,
} from "lucide-react";
import { apiClient } from "@/lib/api";
import { executeToolCall } from "@/lib/chat-tools";
import { useEditorStore } from "@/stores/editor-store";
import type { Timeline } from "@/types/timeline";
import type {
  ChatAgentCard,
  ChatMessage,
  PinnedRef,
} from "@/stores/editor-store";
import type { CrewRoleName } from "@/types/crew";
import { seedShowcaseChatIfEmpty } from "@/lib/demo-chat-seed";
import { AIToolsPanel, type AITool } from "./AIToolsPanel";
import { PinnedRefChip } from "./chat/PinnedRefChip";
import { TabStrip } from "@/components/atoms/TabStrip";
import { fmtTC } from "@/lib/time";
import { cn } from "@/lib/utils";

type AgentCard = ChatAgentCard;

function findLastCardIndex(cards: AgentCard[], role: CrewRoleName): number {
  for (let i = cards.length - 1; i >= 0; i--) {
    const card = cards[i];
    if (card && card.role === role) return i;
  }
  return -1;
}

function AgentIcon({ role }: { role: CrewRoleName }) {
  if (role === "planner") return <Brain className="size-3.5" />;
  if (role === "editor") return <Scissors className="size-3.5" />;
  if (role === "captioner") return <Type className="size-3.5" />;
  return <Users className="size-3.5" />;
}

export function ChatPanel() {
  const [transientMessages, setTransientMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [streaming, setStreaming] = useState(false);
  const [agenticMode, setAgenticMode] = useState(false);
  const [toolsOpen, setToolsOpen] = useState(false);
  const [composerMode, setComposerMode] = useState<"edit" | "ask">("edit");

  const timeline = useEditorStore((s) => s.timeline);
  const activeAssetId = useEditorStore((s) => s.activeAssetId);
  const setTimeline = useEditorStore((s) => s.setTimeline);
  const pinnedRefs = useEditorStore((s) => s.pinnedRefs);
  const pinRef = useEditorStore((s) => s.pinRef);
  const unpinRef = useEditorStore((s) => s.unpinRef);
  const clearPinned = useEditorStore((s) => s.clearPinned);
  const playhead = useEditorStore((s) => s.playhead);
  const provider = useEditorStore((s) => s.provider);
  const activeProjectId = useEditorStore((s) => s.activeProjectId);
  const persistedMessages = useEditorStore(
    (s) => s.chatMessagesByProject[s.activeProjectId ?? ""] ?? [],
  );
  const messages = activeProjectId ? persistedMessages : transientMessages;
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    seedShowcaseChatIfEmpty(activeProjectId);
  }, [activeProjectId]);

  function setMessages(
    updater: ChatMessage[] | ((prev: ChatMessage[]) => ChatMessage[]),
  ): void {
    if (!activeProjectId) {
      setTransientMessages((prev) =>
        typeof updater === "function" ? updater(prev) : updater,
      );
      return;
    }
    const store = useEditorStore.getState();
    const current = store.chatMessagesByProject[activeProjectId] ?? [];
    const next = typeof updater === "function" ? updater(current) : updater;
    store.setChatMessages(activeProjectId, next);
  }

  function onAttachClick() {
    fileInputRef.current?.click();
  }

  function onAttachChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    pinRef({
      id: crypto.randomUUID(),
      kind: "frame",
      label: file.name,
      range: `${(file.size / 1024).toFixed(0)} KB`,
    });
    e.target.value = "";
  }

  function onVoiceClick() {
    if (typeof window === "undefined") return;
    window.alert(
      "Voice input is on the roadmap. For now, type your prompt or pin a clip.",
    );
  }

  function pinPlayhead() {
    pinRef({
      id: crypto.randomUUID(),
      kind: "frame",
      label: `Moment @ ${fmtTC(playhead)}`,
      range: fmtTC(playhead),
    });
  }

  function stripModelToolCallNoise(text: string): string {
    const trimmed = text.trim();
    const looksLikeToolCall =
      /^\{\s*"name"\s*:\s*("[^"]*"|null)\s*,\s*"parameters"\s*:\s*\{[^}]*\}\s*\}\s*$/i.test(
        trimmed,
      ) ||
      /^\{\s*"function"\s*:/i.test(trimmed) ||
      /^\{\s*"tool_call"/i.test(trimmed);
    if (looksLikeToolCall) {
      return "(model attempted a tool call but produced empty arguments - try a more specific prompt like 'trim c0 to 2-6s')";
    }
    return text;
  }

  async function runAutoEditInline(goal: string): Promise<boolean> {
    if (!activeAssetId) return false;
    setMessages((m) => [
      ...m,
      {
        id: crypto.randomUUID(),
        role: "assistant",
        text: "building timeline...",
      },
    ]);
    try {
      const response = await apiClient.autoEdit(activeAssetId, goal);
      const t = response.timeline as unknown as Timeline;
      setTimeline(t);
      const tracks = t.tracks?.length ?? 0;
      const clips = t.tracks?.reduce(
        (n, tr) => n + (tr.clips?.length ?? 0),
        0,
      ) ?? 0;
      setMessages((m) => [
        ...m.slice(0, -1),
        {
          id: crypto.randomUUID(),
          role: "assistant",
          text: `timeline built: ${t.duration.toFixed(1)}s, ${tracks} tracks, ${clips} clips${response.stubbed ? " (stub mode)" : ""}. ask me to refine.`,
        },
      ]);
      return true;
    } catch (err) {
      setMessages((m) => [
        ...m.slice(0, -1),
        {
          id: crypto.randomUUID(),
          role: "assistant",
          text: `[auto-edit failed] ${err instanceof Error ? err.message : String(err)}`,
        },
      ]);
      return false;
    }
  }

  async function runCrew(
    _text: string,
    history: Array<{ role: string; content: string }>,
    refsSnapshot: PinnedRef[],
  ): Promise<void> {
    const assistantId = crypto.randomUUID();
    setMessages((m) => [
      ...m,
      {
        id: assistantId,
        role: "assistant",
        text: "spinning up the crew...",
        agentCards: [],
      },
    ]);

    try {
      const stream = apiClient.streamCrew({
        messages: history,
        timeline: timeline ?? undefined,
        assetId: activeAssetId,
        pinnedRefs: refsSnapshot,
      });
      let provider: string | undefined;
      while (true) {
        const next = await stream.next();
        if (next.done) break;
        const event = next.value;
        if (event.type === "provider") {
          provider = event.provider;
          setMessages((m) =>
            m.map((msg) =>
              msg.id === assistantId ? { ...msg, provider } : msg,
            ),
          );
        } else if (event.type === "agent-start") {
          const card: AgentCard = {
            id: crypto.randomUUID(),
            role: event.role,
            label: event.label,
            goal: event.goal,
            thinking: "",
            toolCalls: [],
            done: false,
          };
          setMessages((m) =>
            m.map((msg) =>
              msg.id === assistantId
                ? {
                    ...msg,
                    text: `crew running (${event.label})...`,
                    agentCards: [...(msg.agentCards ?? []), card],
                  }
                : msg,
            ),
          );
        } else if (event.type === "agent-thinking") {
          setMessages((m) =>
            m.map((msg) => {
              if (msg.id !== assistantId) return msg;
              const cards = msg.agentCards ?? [];
              const lastIndex = findLastCardIndex(cards, event.role);
              const target = cards[lastIndex];
              if (!target) return msg;
              const next = cards.slice();
              next[lastIndex] = {
                ...target,
                thinking: target.thinking + event.delta,
              };
              return { ...msg, agentCards: next };
            }),
          );
        } else if (event.type === "tool-call") {
          const log = await executeToolCall(event.toolCall);
          setMessages((m) =>
            m.map((msg) => {
              if (msg.id !== assistantId) return msg;
              const cards = msg.agentCards ?? [];
              const lastIndex = findLastCardIndex(cards, event.role);
              const target = cards[lastIndex];
              if (!target) return msg;
              const next = cards.slice();
              next[lastIndex] = {
                ...target,
                toolCalls: [...target.toolCalls, log],
              };
              return { ...msg, agentCards: next };
            }),
          );
        } else if (event.type === "agent-done") {
          setMessages((m) =>
            m.map((msg) => {
              if (msg.id !== assistantId) return msg;
              const cards = msg.agentCards ?? [];
              const lastIndex = findLastCardIndex(cards, event.role);
              const target = cards[lastIndex];
              if (!target) return msg;
              const next = cards.slice();
              next[lastIndex] = {
                ...target,
                summary: event.summary,
                done: true,
              };
              return { ...msg, agentCards: next };
            }),
          );
        } else if (event.type === "crew-done") {
          setMessages((m) =>
            m.map((msg) =>
              msg.id === assistantId
                ? { ...msg, text: event.summary, crewSummary: event.summary }
                : msg,
            ),
          );
          break;
        }
      }
    } catch (err) {
      setMessages((m) =>
        m.map((msg) =>
          msg.id === assistantId
            ? {
                ...msg,
                text: `[crew error] ${err instanceof Error ? err.message : String(err)}`,
              }
            : msg,
        ),
      );
    }
  }

  async function send() {
    const text = input.trim();
    if (!text || streaming) return;
    setInput("");

    const refsSnapshot = pinnedRefs;

    setMessages((m) => [
      ...m,
      {
        id: crypto.randomUUID(),
        role: "user",
        text,
        refs: refsSnapshot.length > 0 ? refsSnapshot : undefined,
      },
    ]);

    clearPinned();
    setStreaming(true);

    if (!timeline && activeAssetId) {
      await runAutoEditInline(text);
      setStreaming(false);
      return;
    }

    if (!timeline && !activeAssetId) {
      setMessages((m) => [
        ...m,
        {
          id: crypto.randomUUID(),
          role: "assistant",
          text: "upload and select a video first.",
        },
      ]);
      setStreaming(false);
      return;
    }

    const contextSuffix =
      refsSnapshot.length > 0
        ? `\n\n[pinned refs]\n${refsSnapshot
            .map((r) => `- ${r.kind}: ${r.label} (${r.range})`)
            .join("\n")}`
        : "";
    const history = [
      ...messages.map((m) => ({ role: m.role, content: m.text })),
      { role: "user" as const, content: text + contextSuffix },
    ];

    if (agenticMode) {
      try {
        await runCrew(text, history, refsSnapshot);
      } finally {
        setStreaming(false);
      }
      return;
    }

    const assistantId = crypto.randomUUID();
    setMessages((m) => [
      ...m,
      { id: assistantId, role: "assistant", text: "", toolCalls: [] },
    ]);

    try {
      const stream = apiClient.streamChat({
        messages: history,
        timeline: timeline ?? undefined,
        assetId: activeAssetId,
        pinnedRefs: refsSnapshot,
      });
      let acc = "";
      let provider: string | undefined;
      while (true) {
        const next = await stream.next();
        if (next.done) break;
        const chunk = next.value;
        if (chunk.provider) provider = chunk.provider;
        if (chunk.delta) {
          acc += chunk.delta;
          const cleaned = stripModelToolCallNoise(acc);
          setMessages((m) =>
            m.map((msg) =>
              msg.id === assistantId
                ? { ...msg, text: cleaned, provider }
                : msg,
            ),
          );
        }
        if (chunk.toolCall) {
          const log = await executeToolCall(chunk.toolCall);
          setMessages((m) =>
            m.map((msg) =>
              msg.id === assistantId
                ? { ...msg, toolCalls: [...(msg.toolCalls ?? []), log] }
                : msg,
            ),
          );
        }
        if (chunk.done) break;
      }
    } catch (err) {
      setMessages((m) =>
        m.map((msg) =>
          msg.id === assistantId
            ? {
                ...msg,
                text: `[error] ${err instanceof Error ? err.message : String(err)}`,
              }
            : msg,
        ),
      );
    } finally {
      setStreaming(false);
    }
  }

  const placeholder = !activeAssetId
    ? "upload + select a video first"
    : !timeline
    ? 'try: "make a 15s viral short" or "highlight the best 10s"'
    : composerMode === "ask"
      ? "Ask a question..."
      : 'try: "trim clip c0 to 2-6s" or "delete clip c1"';

  function pickTool(tool: AITool) {
    setToolsOpen(false);
    setInput(input ? `${input} ${tool.label.toLowerCase()}` : tool.label);
  }

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="nle-scroll min-h-0 flex-1 px-3 pb-1.5 pt-2.5">
        {messages.length === 0 ? (
          <EmptyChatHero onPick={setInput} />
        ) : (
          <div className="flex flex-col gap-2.5">
            {messages.map((msg) => (
              <div key={msg.id} className="flex flex-col gap-1">
                {msg.role === "user" ? (
                  <div className="flex flex-col items-end gap-1">
                    {msg.refs && msg.refs.length > 0 && (
                      <div className="flex w-full max-w-[85%] flex-col gap-[3px]">
                        {msg.refs.map((r) => (
                          <PinnedRefChip key={r.id} pin={r} mini />
                        ))}
                      </div>
                    )}
                    <div className="max-w-[85%] rounded-sm bg-panel-2 px-2.5 py-1.5 text-[11.5px] leading-[1.45] text-fg-default">
                      {msg.text}
                    </div>
                  </div>
                ) : (
                  <div className="flex gap-2">
                    <div className="flex size-[18px] shrink-0 items-center justify-center rounded-sm bg-accent-soft text-accent">
                      <Sparkles className="size-2.5" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="whitespace-pre-wrap text-[11.5px] leading-snug text-fg-default">
                        {msg.text || (
                          <span className="text-fg-subtle">...</span>
                        )}
                        {msg.provider && (
                          <span className="ml-2 text-[9px] text-fg-faint">
                            via {msg.provider}
                          </span>
                        )}
                      </div>
                      {msg.toolCalls?.map((tc) => (
                        <div
                          key={tc.id}
                          className={cn(
                            "mt-1 rounded-sm border px-2 py-1 font-mono text-[10.5px]",
                            tc.ok
                              ? "border-success/40 bg-[rgba(78,192,122,0.10)] text-fg-default"
                              : "border-danger/40 bg-[rgba(225,96,96,0.10)] text-danger",
                          )}
                        >
                          <span className="inline-flex items-center gap-1">
                            <Wrench className="size-2.5" />
                            {tc.name}
                          </span>
                          <span className="ml-2 text-fg-muted">{tc.message}</span>
                        </div>
                      ))}
                      {msg.agentCards?.map((card) => (
                        <div
                          key={card.id}
                          className="mt-1 rounded-sm bg-panel-2 px-2 py-1.5"
                        >
                          <div className="flex items-center gap-1.5 text-[10.5px] font-semibold uppercase tracking-wider text-fg-muted">
                            <AgentIcon role={card.role} />
                            <span>{card.label}</span>
                            {!card.done && (
                              <Loader2 className="size-3 animate-spin opacity-60" />
                            )}
                          </div>
                          <div className="mt-1 text-[11px] text-fg-muted">
                            goal: {card.goal}
                          </div>
                          {card.thinking && (
                            <div className="mt-1 whitespace-pre-wrap text-[11px] text-fg-default opacity-80">
                              {card.thinking}
                            </div>
                          )}
                          {card.summary && card.summary !== card.thinking && (
                            <div className="mt-1 text-[11px] text-fg-default">
                              {card.summary}
                            </div>
                          )}
                          {card.toolCalls.map((tc) => (
                            <div
                              key={tc.id}
                              className={cn(
                                "mt-1 rounded-sm border px-2 py-1 font-mono text-[10.5px]",
                                tc.ok
                                  ? "border-success/40 bg-[rgba(78,192,122,0.10)] text-fg-default"
                                  : "border-danger/40 bg-[rgba(225,96,96,0.10)] text-danger",
                              )}
                            >
                              <span className="inline-flex items-center gap-1">
                                <Wrench className="size-2.5" />
                                {tc.name}
                              </span>
                              <span className="ml-2 text-fg-muted">
                                {tc.message}
                              </span>
                            </div>
                          ))}
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="relative border-t border-hairline px-2.5 pb-2 pt-1.5">
        {toolsOpen && (
          <div
            className="absolute bottom-[calc(100%-1px)] left-2.5 right-2.5 z-10 max-h-[360px] overflow-y-auto rounded-md border border-border bg-panel p-2.5"
            style={{ boxShadow: "0 -8px 24px rgba(0,0,0,0.4)" }}
          >
            <div className="mb-2 flex items-center gap-1.5 border-b border-hairline pb-1.5">
              <Sparkles className="size-3 text-accent" />
              <span className="text-[11px] font-semibold text-fg-strong">AI Tools</span>
              <span className="text-[10px] text-fg-subtle">20 actions</span>
              <div className="flex-1" />
              <button
                type="button"
                onClick={() => setToolsOpen(false)}
                className="grid size-[22px] place-items-center rounded-sm text-fg-muted hover:bg-panel-3 hover:text-fg-strong"
              >
                <X className="size-2.5" />
              </button>
            </div>
            <AIToolsPanel onPick={pickTool} />
          </div>
        )}

        {pinnedRefs.length > 0 && (
          <div className="mb-[5px] flex flex-col gap-[3px]">
            {pinnedRefs.map((p) => (
              <PinnedRefChip
                key={p.id}
                pin={p}
                onRemove={() => unpinRef(p.id)}
              />
            ))}
          </div>
        )}

        <div className="flex flex-col gap-1.5 rounded-sm border border-hairline bg-input px-[9px] py-[7px] focus-within:border-accent">
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                send();
              }
            }}
            placeholder={
              pinnedRefs.length > 0 ? "How should I change this?" : placeholder
            }
            disabled={streaming}
            rows={2}
            className="w-full resize-none border-none bg-transparent text-[11.5px] leading-[1.45] text-fg-default outline-none placeholder:text-fg-subtle disabled:opacity-50"
          />
          <div className="flex items-center gap-1">
            <ComposerTBtn
              title="AI tools"
              active={toolsOpen}
              onClick={() => setToolsOpen((v) => !v)}
            >
              <Sparkles className="size-3" />
            </ComposerTBtn>
            <ComposerTBtn title="Attach file" onClick={onAttachClick}>
              <Paperclip className="size-3" />
            </ComposerTBtn>
            <input
              ref={fileInputRef}
              type="file"
              className="hidden"
              onChange={onAttachChange}
            />
            <ComposerTBtn title="Voice input" onClick={onVoiceClick}>
              <Mic className="size-3" />
            </ComposerTBtn>
            <ComposerTBtn title="Reference playhead" onClick={pinPlayhead}>
              <Pin className="size-3" />
            </ComposerTBtn>
            <ComposerTBtn
              title={
                agenticMode
                  ? "Crew mode on - planner + specialists"
                  : "Crew mode off - single chat agent"
              }
              active={agenticMode}
              onClick={() => setAgenticMode((v) => !v)}
            >
              <Users className="size-3" />
            </ComposerTBtn>
            <div className="flex-1" />
            <TabStrip
              size="sm"
              tabs={[
                { id: "edit", label: "Edit" },
                { id: "ask", label: "Ask" },
              ]}
              active={composerMode}
              onChange={(next) => setComposerMode(next as "edit" | "ask")}
            />
            <button
              type="button"
              onClick={send}
              disabled={!input.trim() || streaming}
              className="grid size-[22px] place-items-center rounded-sm bg-accent text-white transition-colors hover:bg-accent-hover disabled:cursor-not-allowed disabled:opacity-40"
              aria-label="send"
              title="Send"
            >
              {streaming ? (
                <Loader2 className="size-3 animate-spin" />
              ) : (
                <ArrowUp className="size-3" />
              )}
            </button>
          </div>
        </div>
        <div className="mt-1 flex justify-between font-mono text-[9.5px] text-fg-subtle">
          <span>{provider === "gemini" ? "Gemini 2.5 Pro" : "Local · qwen2.5:7b"}</span>
          <span>{"⌘/ focus · ⌘⇧A tools"}</span>
        </div>
      </div>
    </div>
  );
}

interface ComposerTBtnProps {
  children: React.ReactNode;
  title: string;
  active?: boolean;
  onClick?: () => void;
}

function ComposerTBtn({ children, title, active, onClick }: ComposerTBtnProps) {
  return (
    <button
      type="button"
      title={title}
      onClick={onClick}
      className={cn(
        "grid size-[22px] place-items-center rounded-sm transition-colors",
        active
          ? "bg-accent-soft text-accent"
          : "text-fg-muted hover:bg-panel-3 hover:text-fg-strong",
      )}
    >
      {children}
    </button>
  );
}

interface EmptyChatHeroProps {
  onPick: (prompt: string) => void;
}

function EmptyChatHero({ onPick }: EmptyChatHeroProps) {
  return (
    <div className="flex flex-col gap-3 pt-2.5">
      <div className="flex size-[30px] items-center justify-center rounded-sm bg-accent-soft text-accent">
        <Sparkles className="size-[15px]" />
      </div>
      <div>
        <div className="text-[14px] font-semibold tracking-tight text-fg-strong">
          How should we edit this?
        </div>
        <div className="mt-px text-[11px] leading-snug text-fg-muted">
          Drop a clip, then tell me what you want. The timeline updates as I work.
        </div>
      </div>
      <div className="mt-0.5 text-[9px] font-semibold uppercase tracking-wider text-fg-subtle">
        Try one
      </div>
      <div className="flex flex-col gap-[3px]">
        {[
          "Auto-edit a 60-sec viral hook",
          "Find the funniest moment",
          "Add captions in viral style",
          "Generate b-roll for the intro",
        ].map((prompt) => (
          <button
            key={prompt}
            type="button"
            onClick={() => onPick(prompt)}
            className="flex items-center gap-2 rounded-sm bg-panel-2 px-[9px] py-1.5 text-left text-[11px] text-fg-default transition-colors hover:bg-panel-3"
          >
            <Sparkles className="size-[11px] text-accent" />
            {prompt}
          </button>
        ))}
      </div>
    </div>
  );
}
