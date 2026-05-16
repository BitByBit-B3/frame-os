import { useState } from "react";
import { Sparkles, Send, Loader2, Wrench } from "lucide-react";
import { apiClient, type ToolCallEvent } from "@/lib/api";
import { useEditorStore } from "@/stores/editor-store";
import { AutoEditModal } from "./AutoEditModal";

interface ToolCallLog {
  id: string;
  name: string;
  arguments: Record<string, unknown>;
  ok: boolean;
  message?: string;
}

interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  text: string;
  provider?: string;
  toolCalls?: ToolCallLog[];
}

export function ChatPanel() {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [streaming, setStreaming] = useState(false);
  const [autoEditOpen, setAutoEditOpen] = useState(false);

  const timeline = useEditorStore((s) => s.timeline);
  const activeAssetId = useEditorStore((s) => s.activeAssetId);
  const trimClip = useEditorStore((s) => s.trimClip);
  const deleteClip = useEditorStore((s) => s.deleteClip);
  const addCaption = useEditorStore((s) => s.addCaption);

  function executeToolCall(call: ToolCallEvent): ToolCallLog {
    const args = call.arguments;
    try {
      switch (call.name) {
        case "trim_clip": {
          const clipId = String(args.clip_id ?? "");
          const inS = Number(args.in_seconds ?? 0);
          const outS = Number(args.out_seconds ?? 0);
          trimClip(clipId, inS, outS);
          return {
            id: call.id,
            name: call.name,
            arguments: args,
            ok: true,
            message: `trimmed ${clipId} to ${inS.toFixed(2)}-${outS.toFixed(2)}s`,
          };
        }
        case "delete_clip": {
          const clipId = String(args.clip_id ?? "");
          deleteClip(clipId);
          return {
            id: call.id,
            name: call.name,
            arguments: args,
            ok: true,
            message: `deleted ${clipId}`,
          };
        }
        case "add_caption": {
          const text = String(args.text ?? "");
          const start = Number(args.start ?? 0);
          const end = Number(args.end ?? 0);
          const style = (String(args.style ?? "default") as "default" | "highlight" | "viral");
          addCaption({ text, start, end, style });
          return {
            id: call.id,
            name: call.name,
            arguments: args,
            ok: true,
            message: `caption "${text}" at ${start.toFixed(2)}-${end.toFixed(2)}s`,
          };
        }
        default:
          return {
            id: call.id,
            name: call.name,
            arguments: args,
            ok: false,
            message: `unknown tool: ${call.name}`,
          };
      }
    } catch (err) {
      return {
        id: call.id,
        name: call.name,
        arguments: args,
        ok: false,
        message: err instanceof Error ? err.message : String(err),
      };
    }
  }

  async function send() {
    const text = input.trim();
    if (!text || streaming) return;
    setInput("");

    const userId = crypto.randomUUID();
    const assistantId = crypto.randomUUID();
    setMessages((m) => [
      ...m,
      { id: userId, role: "user", text },
      { id: assistantId, role: "assistant", text: "", toolCalls: [] },
    ]);

    const history = [
      ...messages.map((m) => ({ role: m.role, content: m.text })),
      { role: "user" as const, content: text },
    ];

    setStreaming(true);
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
          setMessages((m) =>
            m.map((msg) =>
              msg.id === assistantId ? { ...msg, text: acc, provider } : msg,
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

  return (
    <>
      <div className="flex h-full flex-col">
        <div className="flex h-12 shrink-0 items-center justify-between border-b border-outline-variant px-3">
          <h2 className="text-xs font-medium uppercase tracking-wide text-on-surface-variant">
            Chat
          </h2>
          <button
            type="button"
            onClick={() => setAutoEditOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-sm bg-primary px-3 py-1 text-xs font-semibold text-on-primary transition-colors duration-short4 ease-emphasized hover:bg-primary/90"
          >
            <Sparkles className="size-3" />
            Auto-Edit
          </button>
        </div>

        <div className="min-h-0 flex-1 space-y-2 overflow-auto p-3 text-sm">
          {messages.length === 0 ? (
            <p className="text-on-surface-variant/60">
              drop a video, click Auto-Edit, then ask me to refine clips.
            </p>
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
              if ((e.metaKey || e.ctrlKey) && e.key === "Enter") send();
            }}
            placeholder='try: "trim clip c0 to 2-6s" or "delete clip c1"'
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
