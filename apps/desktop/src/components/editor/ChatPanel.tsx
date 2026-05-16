import { useState } from "react";
import {
  Sparkles,
  Send,
  Loader2,
  Wrench,
  Brain,
  Scissors,
  Type,
  Users,
} from "lucide-react";
import { apiClient, type ToolCallEvent } from "@/lib/api";
import { useEditorStore } from "@/stores/editor-store";
import { AutoEditModal } from "./AutoEditModal";
import type { Timeline } from "@/types/timeline";
import type { CrewRoleName } from "@/types/crew";

interface ToolCallLog {
  id: string;
  name: string;
  arguments: Record<string, unknown>;
  ok: boolean;
  message?: string;
}

interface AgentCard {
  id: string;
  role: CrewRoleName;
  label: string;
  goal: string;
  thinking: string;
  summary?: string;
  toolCalls: ToolCallLog[];
  done: boolean;
}

interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  text: string;
  provider?: string;
  toolCalls?: ToolCallLog[];
  agentCards?: AgentCard[];
  crewSummary?: string;
}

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
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [streaming, setStreaming] = useState(false);
  const [autoEditOpen, setAutoEditOpen] = useState(false);
  const [agenticMode, setAgenticMode] = useState(false);

  const timeline = useEditorStore((s) => s.timeline);
  const activeAssetId = useEditorStore((s) => s.activeAssetId);
  const setTimeline = useEditorStore((s) => s.setTimeline);
  const trimClip = useEditorStore((s) => s.trimClip);
  const deleteClip = useEditorStore((s) => s.deleteClip);
  const addCaption = useEditorStore((s) => s.addCaption);

  function clipExists(id: string): boolean {
    const t = useEditorStore.getState().timeline;
    if (!t) return false;
    return t.tracks.some((tr) =>
      (tr.clips ?? []).some((c) => c.id === id),
    );
  }

  function executeToolCall(call: ToolCallEvent): ToolCallLog {
    const args = call.arguments;
    const base = { id: call.id, name: call.name, arguments: args };
    try {
      switch (call.name) {
        case "trim_clip": {
          const clipId = String(args.clip_id ?? "");
          const inS = Number(args.in_seconds ?? 0);
          const outS = Number(args.out_seconds ?? 0);
          if (!clipExists(clipId)) {
            return {
              ...base,
              ok: false,
              message: `no clip "${clipId}" in timeline — run Auto-Edit first`,
            };
          }
          trimClip(clipId, inS, outS);
          return {
            ...base,
            ok: true,
            message: `trimmed ${clipId} to ${inS.toFixed(2)}-${outS.toFixed(2)}s`,
          };
        }
        case "delete_clip": {
          const clipId = String(args.clip_id ?? "");
          if (!clipExists(clipId)) {
            return {
              ...base,
              ok: false,
              message: `no clip "${clipId}" in timeline`,
            };
          }
          deleteClip(clipId);
          return { ...base, ok: true, message: `deleted ${clipId}` };
        }
        case "add_caption": {
          if (!useEditorStore.getState().timeline) {
            return {
              ...base,
              ok: false,
              message: "no timeline — run Auto-Edit first",
            };
          }
          const text = String(args.text ?? "");
          const start = Number(args.start ?? 0);
          const end = Number(args.end ?? 0);
          const style = String(args.style ?? "default") as
            | "default"
            | "highlight"
            | "viral";
          addCaption({ text, start, end, style });
          return {
            ...base,
            ok: true,
            message: `caption "${text}" @ ${start.toFixed(2)}-${end.toFixed(2)}s`,
          };
        }
        default:
          return { ...base, ok: false, message: `unknown tool: ${call.name}` };
      }
    } catch (err) {
      return {
        ...base,
        ok: false,
        message: err instanceof Error ? err.message : String(err),
      };
    }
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
      return "(model attempted a tool call but produced empty arguments — try a more specific prompt like 'trim c0 to 2-6s')";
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
          text: `timeline built: ${t.duration.toFixed(1)}s, ${tracks} tracks, ${clips} clips${response.stubbed ? " (stub mode, no Gemini key)" : ""}. ask me to refine.`,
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
    text: string,
    history: Array<{ role: string; content: string }>,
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
          const log = executeToolCall(event.toolCall);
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

    setMessages((m) => [
      ...m,
      { id: crypto.randomUUID(), role: "user", text },
    ]);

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

    const history = [
      ...messages.map((m) => ({ role: m.role, content: m.text })),
      { role: "user" as const, content: text },
    ];

    if (agenticMode) {
      try {
        await runCrew(text, history);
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
          const log = executeToolCall(chunk.toolCall);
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
    : 'try: "trim clip c0 to 2-6s" or "delete clip c1"';

  return (
    <>
      <div className="flex h-full flex-col">
        <div className="flex h-12 shrink-0 items-center justify-between border-b border-outline-variant px-3">
          <h2 className="text-xs font-medium uppercase tracking-wide text-on-surface-variant">
            Chat
          </h2>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setAgenticMode((v) => !v)}
              aria-pressed={agenticMode}
              title={
                agenticMode
                  ? "agentic mode on — planner + specialists"
                  : "agentic mode off — single chat agent"
              }
              className={
                agenticMode
                  ? "inline-flex items-center gap-1.5 rounded-sm bg-accent-strong/20 px-2 py-1 text-[11px] font-semibold text-on-surface ring-1 ring-accent-strong/40"
                  : "inline-flex items-center gap-1.5 rounded-sm bg-surface-container-high px-2 py-1 text-[11px] font-medium text-on-surface-variant hover:bg-surface-container-highest"
              }
            >
              <Users className="size-3" />
              Crew
            </button>
            <button
              type="button"
              onClick={() => setAutoEditOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-sm bg-primary px-3 py-1 text-xs font-semibold text-on-primary transition-colors duration-short4 ease-emphasized hover:bg-primary/90"
            >
              <Sparkles className="size-3" />
              Auto-Edit
            </button>
          </div>
        </div>

        <div className="min-h-0 flex-1 space-y-2 overflow-auto p-3 text-sm">
          {messages.length === 0 ? (
            <div className="space-y-2 text-on-surface-variant">
              <p className="opacity-70">
                tip: just type what you want and i'll build a timeline.
              </p>
              <ul className="list-disc pl-4 text-[11px] opacity-50">
                <li>"make a 15s viral short"</li>
                <li>"highlight the best 10 seconds"</li>
                <li>"3 punchy clips with captions"</li>
              </ul>
            </div>
          ) : (
            messages.map((msg) => (
              <div key={msg.id} className="space-y-1">
                <div
                  className={
                    msg.role === "user"
                      ? "rounded-md bg-primary-container/40 px-3 py-2 text-on-primary-container"
                      : "rounded-md bg-surface-container-high px-3 py-2 text-on-surface"
                  }
                >
                  {msg.text || (
                    <span className="text-on-surface-variant/60">...</span>
                  )}
                  {msg.provider && msg.role === "assistant" && (
                    <span className="ml-2 text-[10px] text-on-surface-variant/50">
                      via {msg.provider}
                    </span>
                  )}
                </div>
                {msg.toolCalls?.map((tc) => (
                  <div
                    key={tc.id}
                    className={
                      tc.ok
                        ? "rounded-sm border border-accent-strong/30 bg-accent-strong/10 px-2 py-1 font-mono text-[11px] text-on-surface"
                        : "rounded-sm border border-error/30 bg-error-container/40 px-2 py-1 font-mono text-[11px] text-on-error-container"
                    }
                  >
                    <span className="inline-flex items-center gap-1">
                      <Wrench className="size-3" />
                      {tc.name}
                    </span>
                    <span className="ml-2 opacity-70">{tc.message}</span>
                  </div>
                ))}
                {msg.agentCards?.map((card) => (
                  <div
                    key={card.id}
                    className="rounded-md border border-outline-variant bg-surface-container px-3 py-2"
                  >
                    <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-on-surface-variant">
                      <AgentIcon role={card.role} />
                      <span>{card.label}</span>
                      {!card.done && (
                        <Loader2 className="size-3 animate-spin opacity-60" />
                      )}
                    </div>
                    <div className="mt-1 text-[12px] text-on-surface-variant">
                      goal: {card.goal}
                    </div>
                    {card.thinking && (
                      <div className="mt-1 whitespace-pre-wrap text-[12px] text-on-surface opacity-80">
                        {card.thinking}
                      </div>
                    )}
                    {card.summary && card.summary !== card.thinking && (
                      <div className="mt-1 text-[12px] text-on-surface">
                        {card.summary}
                      </div>
                    )}
                    {card.toolCalls.map((tc) => (
                      <div
                        key={tc.id}
                        className={
                          tc.ok
                            ? "mt-1 rounded-sm border border-accent-strong/30 bg-accent-strong/10 px-2 py-1 font-mono text-[11px] text-on-surface"
                            : "mt-1 rounded-sm border border-error/30 bg-error-container/40 px-2 py-1 font-mono text-[11px] text-on-error-container"
                        }
                      >
                        <span className="inline-flex items-center gap-1">
                          <Wrench className="size-3" />
                          {tc.name}
                        </span>
                        <span className="ml-2 opacity-70">{tc.message}</span>
                      </div>
                    ))}
                  </div>
                ))}
              </div>
            ))
          )}
        </div>

        <div className="flex gap-2 border-t border-outline-variant p-3">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") send();
            }}
            placeholder={placeholder}
            disabled={streaming}
            className="min-w-0 flex-1 rounded-md border border-outline-variant bg-surface px-3 py-2 text-sm placeholder:text-on-surface-variant/50 focus:border-primary focus:outline-none disabled:opacity-50"
          />
          <button
            type="button"
            onClick={send}
            disabled={!input.trim() || streaming}
            className="rounded-md bg-primary px-3 text-on-primary transition-colors duration-short4 ease-emphasized hover:bg-primary/90 disabled:opacity-40"
            aria-label="send"
          >
            {streaming ? (
              <Loader2 className="size-4 animate-spin" />
            ) : (
              <Send className="size-4" />
            )}
          </button>
        </div>
      </div>

      <AutoEditModal open={autoEditOpen} onClose={() => setAutoEditOpen(false)} />
    </>
  );
}
