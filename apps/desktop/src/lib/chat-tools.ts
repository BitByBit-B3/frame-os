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
  const store = useEditorStore.getState();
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
        store.deleteClip(clipId);
        return { ...base, ok: true, message: `deleted ${clipId}` };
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
        const style: "default" | "highlight" | "viral" =
          styleRaw === "highlight" || styleRaw === "viral"
            ? styleRaw
            : "default";
        store.addCaption({ text, start, end, style });
        return {
          ...base,
          ok: true,
          message: `caption "${text}" @ ${start.toFixed(2)}-${end.toFixed(2)}s`,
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
          message: `image still placed @ ${start.toFixed(2)}s for ${duration.toFixed(2)}s`,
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
