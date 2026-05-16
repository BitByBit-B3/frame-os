import { useState } from "react";
import { Sparkles, Send } from "lucide-react";

/**
 * Right panel — Gemini chat with tool-call rendering and the Auto-Edit button.
 *
 * Will use @ai-sdk/react's useChat hook against the backend /chat SSE endpoint
 * once that lands. For now: local-only message state to keep the UI shape.
 */
export function ChatPanel() {
  const [messages, setMessages] = useState<Array<{ role: "user"; text: string }>>([]);
  const [input, setInput] = useState("");

  function send() {
    const text = input.trim();
    if (!text) return;
    setMessages((m) => [...m, { role: "user", text }]);
    setInput("");
    // TODO: wire to backend /chat once it exists
  }

  return (
    <div className="flex h-full flex-col">
      <div className="flex h-12 shrink-0 items-center justify-between border-b border-outline-variant px-3">
        <h2 className="text-xs font-medium uppercase tracking-wide text-on-surface-variant">
          Chat
        </h2>
        <button
          type="button"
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
          messages.map((msg, idx) => (
            <div
              key={idx}
              className="rounded-md bg-surface-container-high px-3 py-2 text-on-surface"
            >
              {msg.text}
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
          placeholder="talk to Gemini… ⌘↩ to send"
          className="min-w-0 flex-1 rounded-md border border-outline-variant bg-surface px-3 py-2 text-sm placeholder:text-on-surface-variant/50 focus:border-primary focus:outline-none"
        />
        <button
          type="button"
          onClick={send}
          disabled={!input.trim()}
          className="rounded-md bg-primary px-3 text-on-primary transition-colors duration-short4 ease-emphasized hover:bg-primary/90 disabled:opacity-40"
          aria-label="send"
        >
          <Send className="size-4" />
        </button>
      </div>
    </div>
  );
}
