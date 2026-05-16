import { useEditorStore } from "@/stores/editor-store";
import type { ToolCallEvent } from "@/lib/api";

export interface ToolCallLog {
  id: string;
  name: string;
  arguments: Record<string, unknown>;
  ok: boolean;
  message?: string;
}

function clipExists(id: string): boolean {
  const t = useEditorStore.getState().timeline;
  if (!t) return false;
  return t.tracks.some((tr) => (tr.clips ?? []).some((c) => c.id === id));
}

export function executeToolCall(call: ToolCallEvent): ToolCallLog {
  const args = call.arguments;
  const base = { id: call.id, name: call.name, arguments: args };
  const store = useEditorStore.getState() as ReturnType<
    typeof useEditorStore.getState
  > & {
    updateClipStart?: (clipId: string, start: number) => void;
  };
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
            message: `no clip "${clipId}" in timeline - run Auto-Edit first`,
          };
        }
        store.trimClip(clipId, inS, outS);
        return {
          ...base,
          ok: true,
          message: `ok: trimmed ${clipId} to ${inS.toFixed(2)}-${outS.toFixed(2)}s`,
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
        store.deleteClip(clipId);
        return { ...base, ok: true, message: `ok: deleted ${clipId}` };
      }
      case "ripple_delete_clip": {
        const clipId = String(args.clip_id ?? "");
        if (!clipExists(clipId)) {
          return {
            ...base,
            ok: false,
            message: `no clip "${clipId}" in timeline`,
          };
        }
        store.rippleDeleteClip(clipId);
        return {
          ...base,
          ok: true,
          message: `ok: ripple-deleted ${clipId}`,
        };
      }
      case "cut_clip_at_playhead": {
        const clipId = String(args.clip_id ?? "");
        if (!clipExists(clipId)) {
          return {
            ...base,
            ok: false,
            message: `no clip "${clipId}" in timeline`,
          };
        }
        if (args.at_seconds != null) {
          store.setPlayhead(Number(args.at_seconds));
        }
        store.splitClipAtPlayhead(clipId);
        const ph = useEditorStore.getState().playhead;
        return {
          ...base,
          ok: true,
          message: `ok: cut ${clipId} at ${ph.toFixed(2)}s`,
        };
      }
      case "move_clip_start": {
        const clipId = String(args.clip_id ?? "");
        const startS = Number(args.start_seconds ?? 0);
        if (!clipExists(clipId)) {
          return {
            ...base,
            ok: false,
            message: `no clip "${clipId}" in timeline`,
          };
        }
        if (typeof store.updateClipStart !== "function") {
          return {
            ...base,
            ok: false,
            message: "move_clip_start not yet wired in store",
          };
        }
        store.updateClipStart(clipId, startS);
        return {
          ...base,
          ok: true,
          message: `ok: moved ${clipId} to ${startS.toFixed(2)}s`,
        };
      }
      case "add_caption_at_playhead": {
        if (!store.timeline) {
          return {
            ...base,
            ok: false,
            message: "no timeline - run Auto-Edit first",
          };
        }
        const text = args.text != null ? String(args.text) : undefined;
        store.addCaptionAtPlayhead(text);
        const ph = useEditorStore.getState().playhead;
        return {
          ...base,
          ok: true,
          message: `ok: caption "${text ?? "new caption"}" @ ${ph.toFixed(2)}s`,
        };
      }
      case "seek_to": {
        const sec = Number(args.seconds ?? 0);
        store.setPlayhead(sec);
        return {
          ...base,
          ok: true,
          message: `ok: seek to ${sec.toFixed(2)}s`,
        };
      }
      case "add_caption": {
        if (!store.timeline) {
          return {
            ...base,
            ok: false,
            message: "no timeline - run Auto-Edit first",
          };
        }
        const text = String(args.text ?? "");
        const start = Number(args.start ?? 0);
        const end = Number(args.end ?? 0);
        const styleRaw = String(args.style ?? "default");
        const style: "default" | "highlight" | "viral" | "bg" =
          styleRaw === "highlight" || styleRaw === "viral" || styleRaw === "bg"
            ? styleRaw
            : "default";
        store.addCaption({ text, start, end, style });
        return {
          ...base,
          ok: true,
          message: `ok: caption "${text}" @ ${start.toFixed(2)}-${end.toFixed(2)}s`,
        };
      }
      case "add_image_still": {
        if (!store.timeline) {
          return {
            ...base,
            ok: false,
            message: "no timeline - run Auto-Edit first",
          };
        }
        const source = String(args.source ?? "");
        const start = Number(args.start ?? 0);
        const duration = Number(args.duration ?? 2);
        if (!source) {
          return {
            ...base,
            ok: false,
            message: "missing image source url",
          };
        }
        store.addImageStill({
          id: crypto.randomUUID(),
          source,
          start,
          duration,
          transform: {},
        });
        return {
          ...base,
          ok: true,
          message: `ok: image still placed @ ${start.toFixed(2)}s for ${duration.toFixed(2)}s`,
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
