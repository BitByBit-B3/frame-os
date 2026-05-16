import { useState } from "react";
import { Sparkles, Send, Loader2 } from "lucide-react";
import { apiClient } from "@/lib/api";
import { AutoEditModal } from "./AutoEditModal";

interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  text: string;
  provider?: string;
}

export function ChatPanel() {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [streaming, setStreaming] = useState(false);
  const [autoEditOpen, setAutoEditOpen] = useState(false);

  async function send() {
    const text = input.trim();
    if (!text || streaming) return;
    setInput("");

    const userId = crypto.randomUUID();
    const assistantId = crypto.randomUUID();
    setMessages((m) => [
      ...m,
      { id: userId, role: "user", text },
      { id: assistantId, role: "assistant", text: "" },
    ]);

    const history = [...messages, { role: "user" as const, content: text }];
    setStreaming(true);
    try {
      const stream = apiClient.streamChat(
        history.map((m) => ("text" in m
          ? { role: m.role, content: m.text }
          : { role: m.role, content: m.content })),
      );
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
              drop a video first, then ask me to edit it.
            </p>
          ) : (
            messages.map((msg) => (
              <div
                key={msg.id}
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
            placeholder="talk to your editor, cmd+enter to send"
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
