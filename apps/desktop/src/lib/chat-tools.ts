import { useEditorStore, type LLMProvider } from "@/stores/editor-store";
import { apiClient } from "@/lib/api";
import type { ToolCallEvent } from "@/lib/api";
import type {
  Caption,
  Clip,
  ClipColor,
  ClipTransform,
  ImageStill,
  LutName,
  Timeline,
  TimelineMarker,
  TrackKind,
  TransitionKind,
} from "@/types/timeline";

export interface ToolCallLog {
  id: string;
  name: string;
  arguments: Record<string, unknown>;
  ok: boolean;
  message?: string;
}

type ToolResult =
  | { ok: true; message: string }
  | { ok: false; message: string };

function clipExists(id: string): boolean {
  const t = useEditorStore.getState().timeline;
  if (!t) return false;
  return t.tracks.some((tr) => (tr.clips ?? []).some((c) => c.id === id));
}

function captionCount(): number {
  const t = useEditorStore.getState().timeline;
  if (!t) return 0;
  return t.tracks.reduce((n, tr) => n + (tr.captions?.length ?? 0), 0);
}

function isFiniteNumber(v: unknown): v is number {
  return typeof v === "number" && Number.isFinite(v);
}

function sanitizeNumberPatch<T>(
  patch: unknown,
  allowed: ReadonlySet<keyof T & string>,
): { ok: true; patch: Partial<T> } | { ok: false; error: string } {
  if (!patch || typeof patch !== "object") {
    return { ok: false, error: "patch must be an object" };
  }
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(patch as Record<string, unknown>)) {
    if (!allowed.has(k as keyof T & string)) continue;
    if (v == null) continue;
    if (typeof v === "number") {
      if (!Number.isFinite(v)) {
        return { ok: false, error: `NaN/Infinity not allowed for ${k}` };
      }
      out[k] = v;
    } else {
      out[k] = v;
    }
  }
  return { ok: true, patch: out as Partial<T> };
}

type ColorKey = keyof ClipColor & string;
type TransformKey = keyof ClipTransform & string;
type ClipPropKey = "volume" | "opacity" | "speed";

const COLOR_KEYS: ReadonlySet<ColorKey> = new Set<ColorKey>([
  "lut",
  "lift",
  "gamma",
  "gain",
  "exposure",
  "contrast",
  "highlights",
  "shadows",
  "saturation",
  "vibrance",
  "temp",
  "tint",
]);

const TRANSFORM_KEYS: ReadonlySet<TransformKey> = new Set<TransformKey>([
  "crop",
  "zoom",
  "track_face",
  "x",
  "y",
  "rotation",
  "opacity",
]);

const CLIP_PROP_KEYS: ReadonlySet<ClipPropKey> = new Set<ClipPropKey>([
  "volume",
  "opacity",
  "speed",
]);

const VALID_LUTS: ReadonlySet<string> = new Set([
  "neutral",
  "teal-orange",
  "mono",
  "warm",
  "cool",
  "high-contrast",
]);

const VALID_CAPTION_STYLES: ReadonlySet<string> = new Set([
  "default",
  "highlight",
  "viral",
  "bg",
]);

const VALID_TRANSITION_KINDS: ReadonlySet<string> = new Set([
  "cut",
  "dissolve",
  "dip-to-black",
  "push",
  "wipe",
]);

const VALID_TRACK_KINDS: ReadonlySet<string> = new Set([
  "video",
  "audio",
  "captions",
  "broll",
  "music",
  "image",
]);

const VALID_ASPECTS: ReadonlySet<string> = new Set(["9:16", "1:1", "16:9"]);
const VALID_PROVIDERS: ReadonlySet<string> = new Set(["gemini", "local"]);

function toClipFromArgs(raw: unknown): Clip | null {
  if (!raw || typeof raw !== "object") return null;
  const r = raw as Record<string, unknown>;
  const source = typeof r.source === "string" ? r.source : null;
  const inS = isFiniteNumber(r.in_seconds)
    ? r.in_seconds
    : isFiniteNumber(r.in)
      ? r.in
      : null;
  const outS = isFiniteNumber(r.out_seconds)
    ? r.out_seconds
    : isFiniteNumber(r.out)
      ? r.out
      : null;
  const start = isFiniteNumber(r.start) ? r.start : null;
  if (!source || inS == null || outS == null || start == null) return null;
  const transform =
    r.transform && typeof r.transform === "object"
      ? (r.transform as ClipTransform)
      : {};
  return {
    id: typeof r.id === "string" && r.id ? r.id : `c-${crypto.randomUUID().slice(0, 6)}`,
    source,
    in: inS,
    out: outS,
    start,
    transform,
  };
}

async function runTool(call: ToolCallEvent): Promise<ToolResult> {
  const args = call.arguments;
  const store = useEditorStore.getState();
  const timeline = store.timeline;

  switch (call.name) {
    case "trim_clip": {
      const clipId = String(args.clip_id ?? "");
      const inS = Number(args.in_seconds ?? 0);
      const outS = Number(args.out_seconds ?? 0);
      if (!clipExists(clipId)) {
        return { ok: false, message: `no clip "${clipId}" in timeline` };
      }
      if (!Number.isFinite(inS) || !Number.isFinite(outS)) {
        return { ok: false, message: "in/out must be finite numbers" };
      }
      if (outS <= inS) {
        return { ok: false, message: "out_seconds must be > in_seconds" };
      }
      store.trimClip(clipId, inS, outS);
      return {
        ok: true,
        message: `trimmed ${clipId} to ${inS.toFixed(2)}-${outS.toFixed(2)}s`,
      };
    }

    case "delete_clip":
    case "ripple_delete_clip": {
      const clipId = String(args.clip_id ?? "");
      if (!clipExists(clipId)) {
        return { ok: false, message: `no clip "${clipId}" in timeline` };
      }
      store.rippleDeleteClip(clipId);
      return { ok: true, message: `ripple-deleted ${clipId}` };
    }

    case "delete_clip_keep_gap": {
      const clipId = String(args.clip_id ?? "");
      if (!clipExists(clipId)) {
        return { ok: false, message: `no clip "${clipId}" in timeline` };
      }
      store.deleteClipKeepGap(clipId);
      return { ok: true, message: `deleted ${clipId} (gap kept)` };
    }

    case "split_clip_at_playhead":
    case "cut_clip_at_playhead": {
      const clipId = String(args.clip_id ?? "");
      if (!clipExists(clipId)) {
        return { ok: false, message: `no clip "${clipId}" in timeline` };
      }
      if (args.at_seconds != null) {
        const at = Number(args.at_seconds);
        if (!Number.isFinite(at)) {
          return { ok: false, message: "at_seconds must be finite" };
        }
        store.setPlayhead(at);
      }
      store.splitClipAtPlayhead(clipId);
      const ph = useEditorStore.getState().playhead;
      return { ok: true, message: `split ${clipId} at ${ph.toFixed(2)}s` };
    }

    case "move_clip_start": {
      const clipId = String(args.clip_id ?? "");
      const startS = Number(args.start_seconds ?? 0);
      if (!clipExists(clipId)) {
        return { ok: false, message: `no clip "${clipId}" in timeline` };
      }
      if (!Number.isFinite(startS)) {
        return { ok: false, message: "start_seconds must be finite" };
      }
      store.updateClipStart(clipId, startS);
      return { ok: true, message: `moved ${clipId} to ${startS.toFixed(2)}s` };
    }

    case "add_clip": {
      if (!timeline) {
        return { ok: false, message: "no timeline yet" };
      }
      const clip = toClipFromArgs(args.clip);
      if (!clip) {
        return { ok: false, message: "invalid clip payload" };
      }
      const trackIndex = isFiniteNumber(args.track_index)
        ? (args.track_index as number)
        : undefined;
      store.addClip(clip, trackIndex);
      return {
        ok: true,
        message: `added clip ${clip.id} @ ${clip.start.toFixed(2)}s`,
      };
    }

    case "update_clip_transform": {
      const clipId = String(args.clip_id ?? "");
      if (!clipExists(clipId)) {
        return { ok: false, message: `no clip "${clipId}" in timeline` };
      }
      const sanitized = sanitizeNumberPatch<ClipTransform>(
        args.patch,
        TRANSFORM_KEYS,
      );
      if (!sanitized.ok) return { ok: false, message: sanitized.error };
      store.updateClipTransform(clipId, sanitized.patch);
      return { ok: true, message: `updated transform on ${clipId}` };
    }

    case "update_clip_properties": {
      const clipId = String(args.clip_id ?? "");
      if (!clipExists(clipId)) {
        return { ok: false, message: `no clip "${clipId}" in timeline` };
      }
      const sanitized = sanitizeNumberPatch<{
        volume?: number;
        opacity?: number;
        speed?: number;
      }>(args.patch, CLIP_PROP_KEYS);
      if (!sanitized.ok) return { ok: false, message: sanitized.error };
      store.updateClipProperties(clipId, sanitized.patch);
      return { ok: true, message: `updated properties on ${clipId}` };
    }

    case "set_clip_transition": {
      const clipId = String(args.clip_id ?? "");
      const side = String(args.side ?? "");
      const kind = String(args.kind ?? "");
      if (!clipExists(clipId)) {
        return { ok: false, message: `no clip "${clipId}" in timeline` };
      }
      if (side !== "in" && side !== "out") {
        return { ok: false, message: `side must be "in" or "out"` };
      }
      if (!VALID_TRANSITION_KINDS.has(kind)) {
        return { ok: false, message: `invalid transition kind "${kind}"` };
      }
      store.setClipTransition(clipId, side, kind as TransitionKind);
      return {
        ok: true,
        message: `set ${side} transition on ${clipId} to ${kind}`,
      };
    }

    case "update_clip_color": {
      const clipId = String(args.clip_id ?? "");
      if (!clipExists(clipId)) {
        return { ok: false, message: `no clip "${clipId}" in timeline` };
      }
      const sanitized = sanitizeNumberPatch<ClipColor>(args.patch, COLOR_KEYS);
      if (!sanitized.ok) return { ok: false, message: sanitized.error };
      if (
        sanitized.patch.lut != null &&
        !VALID_LUTS.has(String(sanitized.patch.lut))
      ) {
        return { ok: false, message: `invalid LUT name` };
      }
      store.updateClipColor(clipId, sanitized.patch);
      return { ok: true, message: `updated color on ${clipId}` };
    }

    case "apply_color_patch_to_all_clips": {
      const sanitized = sanitizeNumberPatch<ClipColor>(args.patch, COLOR_KEYS);
      if (!sanitized.ok) return { ok: false, message: sanitized.error };
      if (
        sanitized.patch.lut != null &&
        !VALID_LUTS.has(String(sanitized.patch.lut))
      ) {
        return { ok: false, message: `invalid LUT name` };
      }
      store.applyColorPatchToAllClips(sanitized.patch);
      return { ok: true, message: `applied color patch to every clip` };
    }

    case "reset_clip_color": {
      const clipId = String(args.clip_id ?? "");
      if (!clipExists(clipId)) {
        return { ok: false, message: `no clip "${clipId}" in timeline` };
      }
      store.resetClipColor(clipId);
      return { ok: true, message: `reset color on ${clipId}` };
    }

    case "reset_all_clips_color": {
      store.resetAllClipsColor();
      return { ok: true, message: `reset color on all clips` };
    }

    case "apply_lut_to_clip": {
      const clipId = String(args.clip_id ?? "");
      const lut = String(args.lut ?? "");
      if (!clipExists(clipId)) {
        return { ok: false, message: `no clip "${clipId}" in timeline` };
      }
      if (!VALID_LUTS.has(lut)) {
        return { ok: false, message: `invalid LUT "${lut}"` };
      }
      store.applyLutToClip(clipId, lut as LutName);
      return { ok: true, message: `applied LUT ${lut} to ${clipId}` };
    }

    case "apply_lut_to_all_clips": {
      const lut = String(args.lut ?? "");
      if (!VALID_LUTS.has(lut)) {
        return { ok: false, message: `invalid LUT "${lut}"` };
      }
      store.applyLutToAllClips(lut as LutName);
      return { ok: true, message: `applied LUT ${lut} to every clip` };
    }

    case "add_caption_at_playhead": {
      if (!timeline) {
        return { ok: false, message: "no timeline yet" };
      }
      const text = args.text != null ? String(args.text) : undefined;
      store.addCaptionAtPlayhead(text);
      const ph = useEditorStore.getState().playhead;
      return {
        ok: true,
        message: `caption "${text ?? "new caption"}" @ ${ph.toFixed(2)}s`,
      };
    }

    case "add_caption": {
      if (!timeline) {
        return { ok: false, message: "no timeline yet" };
      }
      const text = String(args.text ?? "");
      const start = Number(args.start ?? 0);
      const end = Number(args.end ?? 0);
      const styleRaw = String(args.style ?? "default");
      const style: Caption["style"] = VALID_CAPTION_STYLES.has(styleRaw)
        ? (styleRaw as Caption["style"])
        : "default";
      if (!text) {
        return { ok: false, message: "caption text is required" };
      }
      if (!Number.isFinite(start) || !Number.isFinite(end) || end <= start) {
        return { ok: false, message: "invalid caption range" };
      }
      store.addCaption({ text, start, end, style });
      return {
        ok: true,
        message: `caption "${text}" @ ${start.toFixed(2)}-${end.toFixed(2)}s`,
      };
    }

    case "move_caption": {
      const idx = Number(args.caption_index ?? -1);
      const start = Number(args.start ?? -1);
      const end = Number(args.end ?? -1);
      if (!Number.isInteger(idx) || idx < 0 || idx >= captionCount()) {
        return { ok: false, message: `caption_index ${idx} out of range` };
      }
      if (!Number.isFinite(start) || !Number.isFinite(end) || end <= start) {
        return { ok: false, message: "invalid caption range" };
      }
      store.moveCaption(idx, start, end);
      return {
        ok: true,
        message: `moved caption ${idx} -> ${start.toFixed(2)}-${end.toFixed(2)}s`,
      };
    }

    case "update_caption_text": {
      const idx = Number(args.caption_index ?? -1);
      const text = String(args.text ?? "");
      if (!Number.isInteger(idx) || idx < 0 || idx >= captionCount()) {
        return { ok: false, message: `caption_index ${idx} out of range` };
      }
      if (!text) {
        return { ok: false, message: "caption text required" };
      }
      store.updateCaptionText(idx, text);
      return { ok: true, message: `caption ${idx} text updated` };
    }

    case "set_caption_style": {
      const idx = Number(args.caption_index ?? -1);
      const styleRaw = String(args.style ?? "");
      if (!Number.isInteger(idx) || idx < 0 || idx >= captionCount()) {
        return { ok: false, message: `caption_index ${idx} out of range` };
      }
      if (!VALID_CAPTION_STYLES.has(styleRaw)) {
        return { ok: false, message: `invalid caption style "${styleRaw}"` };
      }
      store.setCaptionStyle(idx, styleRaw as Caption["style"]);
      return { ok: true, message: `caption ${idx} style -> ${styleRaw}` };
    }

    case "apply_caption_style_to_all":
    case "applyStyleToAll": {
      const styleRaw = String(args.style ?? "");
      if (!VALID_CAPTION_STYLES.has(styleRaw)) {
        return { ok: false, message: `invalid caption style "${styleRaw}"` };
      }
      store.applyStyleToAll(styleRaw as Caption["style"]);
      return { ok: true, message: `applied style ${styleRaw} to all captions` };
    }

    case "set_timeline":
    case "set_timeline_from_server": {
      const tl = args.timeline as Timeline | undefined;
      if (!tl || typeof tl !== "object") {
        return { ok: false, message: "timeline payload required" };
      }
      if (call.name === "set_timeline_from_server") {
        store.setTimelineFromServer(tl);
      } else {
        store.setTimeline(tl);
      }
      return { ok: true, message: `replaced timeline` };
    }

    case "add_track": {
      if (!timeline) {
        return { ok: false, message: "no timeline yet" };
      }
      const kind = String(args.kind ?? "");
      if (!VALID_TRACK_KINDS.has(kind)) {
        return { ok: false, message: `invalid track kind "${kind}"` };
      }
      store.addTrack(kind as TrackKind);
      return { ok: true, message: `added ${kind} track` };
    }

    case "remove_track": {
      if (!timeline) {
        return { ok: false, message: "no timeline yet" };
      }
      const idx = Number(args.track_index ?? -1);
      if (!Number.isInteger(idx) || idx < 0 || idx >= timeline.tracks.length) {
        return { ok: false, message: `track_index ${idx} out of range` };
      }
      if (timeline.tracks.length <= 1) {
        return { ok: false, message: "cannot remove the last track" };
      }
      store.removeTrack(idx);
      return { ok: true, message: `removed track ${idx}` };
    }

    case "add_image_still": {
      if (!timeline) {
        return { ok: false, message: "no timeline yet" };
      }
      const source = String(args.source ?? "");
      const start = Number(args.start ?? 0);
      const duration = Number(args.duration ?? 2);
      if (!source) {
        return { ok: false, message: "image source url required" };
      }
      if (!Number.isFinite(start) || !Number.isFinite(duration) || duration <= 0) {
        return { ok: false, message: "invalid start/duration" };
      }
      const still: ImageStill = {
        id: typeof args.id === "string" && args.id ? args.id : crypto.randomUUID(),
        source,
        start,
        duration,
        transform: {},
      };
      store.addImageStill(still);
      return {
        ok: true,
        message: `image still @ ${start.toFixed(2)}s for ${duration.toFixed(2)}s`,
      };
    }

    case "add_marker_at_playhead": {
      if (!timeline) {
        return { ok: false, message: "no timeline yet" };
      }
      store.addMarkerAtPlayhead();
      const ph = useEditorStore.getState().playhead;
      return { ok: true, message: `marker @ ${ph.toFixed(2)}s` };
    }

    case "set_markers": {
      const t = useEditorStore.getState().timeline;
      if (!t) {
        return { ok: false, message: "no timeline yet" };
      }
      const raw = args.markers;
      if (!Array.isArray(raw)) {
        return { ok: false, message: "markers must be an array" };
      }
      const markers: TimelineMarker[] = [];
      for (const m of raw) {
        if (!m || typeof m !== "object") continue;
        const r = m as Record<string, unknown>;
        const frame = Number(r.frame);
        const name = typeof r.name === "string" ? r.name : "";
        if (!Number.isInteger(frame) || frame < 0 || !name) continue;
        const color =
          typeof r.color === "string" &&
          ["blue", "green", "yellow", "purple", "red"].includes(r.color)
            ? (r.color as TimelineMarker["color"])
            : undefined;
        markers.push({ frame, name, ...(color ? { color } : {}) });
      }
      const next: Timeline = {
        ...t,
        metadata: { ...t.metadata, markers },
      };
      store.setTimeline(next);
      return { ok: true, message: `set ${markers.length} marker(s)` };
    }

    case "undo": {
      store.undo();
      return { ok: true, message: "undo applied" };
    }

    case "redo": {
      store.redo();
      return { ok: true, message: "redo applied" };
    }

    case "seek_to": {
      const sec = Number(args.seconds ?? 0);
      if (!Number.isFinite(sec)) {
        return { ok: false, message: "seconds must be finite" };
      }
      store.setPlayhead(sec);
      return { ok: true, message: `seek to ${sec.toFixed(2)}s` };
    }

    case "get_timeline": {
      const t = useEditorStore.getState().timeline;
      if (!t) {
        return { ok: false, message: "no timeline yet" };
      }
      const tracks = t.tracks.length;
      const clips = t.tracks.reduce((n, tr) => n + (tr.clips?.length ?? 0), 0);
      return {
        ok: true,
        message: `${t.duration.toFixed(2)}s, ${tracks} tracks, ${clips} clips`,
      };
    }

    case "run_auto_edit": {
      const assetId = store.activeAssetId ?? "";
      const goal = String(args.goal ?? "");
      if (!assetId) return { ok: false, message: "asset_id required" };
      if (!goal) return { ok: false, message: "goal required" };
      try {
        const response = await apiClient.autoEdit(assetId, goal);
        store.setTimeline(response.timeline as unknown as Timeline);
        return {
          ok: true,
          message: `auto-edit done (${response.stubbed ? "stub" : "ai"})`,
        };
      } catch (err) {
        return {
          ok: false,
          message: `auto-edit failed: ${err instanceof Error ? err.message : String(err)}`,
        };
      }
    }

    case "find_viral_hook": {
      const assetId = store.activeAssetId ?? "";
      if (!assetId) return { ok: false, message: "asset_id required" };
      const windowSeconds = isFiniteNumber(args.window_seconds)
        ? (args.window_seconds as number)
        : undefined;
      try {
        const response = await apiClient.findViralHook(assetId, { windowSeconds });
        store.setTimeline(response.timeline as unknown as Timeline);
        return {
          ok: true,
          message: `hook ${response.start_seconds.toFixed(1)}-${response.end_seconds.toFixed(1)}s (score ${response.score.toFixed(0)})`,
        };
      } catch (err) {
        return {
          ok: false,
          message: `viral hook failed: ${err instanceof Error ? err.message : String(err)}`,
        };
      }
    }

    case "remove_silences": {
      const assetId = store.activeAssetId ?? "";
      if (!assetId) return { ok: false, message: "asset_id required" };
      if (!timeline) return { ok: false, message: "no timeline yet" };
      try {
        const response = await apiClient.removeSilences(assetId, timeline, {
          keepMs: isFiniteNumber(args.keep_ms)
            ? (args.keep_ms as number)
            : undefined,
          thresholdMs: isFiniteNumber(args.threshold_ms)
            ? (args.threshold_ms as number)
            : undefined,
        });
        store.setTimeline(response.timeline as unknown as Timeline);
        return {
          ok: true,
          message: `removed ${response.removed_seconds.toFixed(2)}s across ${response.num_silences} gaps`,
        };
      } catch (err) {
        return {
          ok: false,
          message: `remove silences failed: ${err instanceof Error ? err.message : String(err)}`,
        };
      }
    }

    case "auto_reframe": {
      const assetId = store.activeAssetId ?? "";
      if (!assetId) return { ok: false, message: "asset_id required" };
      if (!timeline) return { ok: false, message: "no timeline yet" };
      const aspectRaw = args.target_aspect != null ? String(args.target_aspect) : undefined;
      if (aspectRaw && !VALID_ASPECTS.has(aspectRaw)) {
        return { ok: false, message: `invalid aspect "${aspectRaw}"` };
      }
      try {
        const response = await apiClient.autoReframe(assetId, timeline, {
          targetAspect: aspectRaw,
        });
        store.setTimeline(response.timeline as unknown as Timeline);
        return { ok: true, message: `reframed to ${aspectRaw ?? "9:16"}` };
      } catch (err) {
        return {
          ok: false,
          message: `auto reframe failed: ${err instanceof Error ? err.message : String(err)}`,
        };
      }
    }

    case "generate_chapters": {
      const assetId = store.activeAssetId ?? "";
      if (!assetId) return { ok: false, message: "asset_id required" };
      try {
        const response = await apiClient.generateChapters(assetId);
        const t = useEditorStore.getState().timeline;
        if (t) {
          const next: Timeline = {
            ...t,
            metadata: { ...t.metadata, markers: response.markers },
          };
          store.setTimeline(next);
        }
        return { ok: true, message: `${response.markers.length} chapter marker(s) placed` };
      } catch (err) {
        return {
          ok: false,
          message: `generate chapters failed: ${err instanceof Error ? err.message : String(err)}`,
        };
      }
    }

    case "generate_image": {
      const prompt = String(args.prompt ?? "");
      if (!prompt) return { ok: false, message: "prompt required" };
      try {
        const response = await apiClient.generateImage({
          prompt,
          width: isFiniteNumber(args.width) ? (args.width as number) : undefined,
          height: isFiniteNumber(args.height) ? (args.height as number) : undefined,
          project_id:
            typeof args.project_id === "string" ? args.project_id : undefined,
        });
        return {
          ok: true,
          message: `image ready: ${response.asset_id}`,
        };
      } catch (err) {
        return {
          ok: false,
          message: `image gen failed: ${err instanceof Error ? err.message : String(err)}`,
        };
      }
    }

    case "generate_video": {
      const prompt = String(args.prompt ?? "");
      if (!prompt) return { ok: false, message: "prompt required" };
      try {
        const response = await apiClient.generateVideo({
          prompt,
          seed_image_url:
            typeof args.seed_image_url === "string"
              ? args.seed_image_url
              : undefined,
          duration_seconds: isFiniteNumber(args.duration_seconds)
            ? (args.duration_seconds as number)
            : undefined,
          project_id:
            typeof args.project_id === "string" ? args.project_id : undefined,
        });
        return { ok: true, message: `video ready: ${response.asset_id}` };
      } catch (err) {
        return {
          ok: false,
          message: `video gen failed: ${err instanceof Error ? err.message : String(err)}`,
        };
      }
    }

    case "generate_music": {
      const prompt = String(args.prompt ?? "");
      if (!prompt) return { ok: false, message: "prompt required" };
      try {
        const response = await apiClient.generateMusic({
          prompt,
          duration_seconds: isFiniteNumber(args.duration_seconds)
            ? (args.duration_seconds as number)
            : undefined,
          project_id:
            typeof args.project_id === "string" ? args.project_id : undefined,
        });
        return { ok: true, message: `music ready: ${response.asset_id}` };
      } catch (err) {
        return {
          ok: false,
          message: `music gen failed: ${err instanceof Error ? err.message : String(err)}`,
        };
      }
    }

    case "create_project": {
      const name = String(args.name ?? "").trim();
      if (!name) return { ok: false, message: "name required" };
      const aspectRaw = args.target_aspect != null ? String(args.target_aspect) : undefined;
      if (aspectRaw && !VALID_ASPECTS.has(aspectRaw)) {
        return { ok: false, message: `invalid aspect "${aspectRaw}"` };
      }
      try {
        const project = await apiClient.createProject({
          name,
          targetAspect: aspectRaw,
          targetDurationSeconds: isFiniteNumber(args.target_duration_seconds)
            ? (args.target_duration_seconds as number)
            : undefined,
        });
        store.addProject(project);
        store.setActiveProject(project.id);
        return { ok: true, message: `project "${project.name}" created (${project.id})` };
      } catch (err) {
        return {
          ok: false,
          message: `create project failed: ${err instanceof Error ? err.message : String(err)}`,
        };
      }
    }

    case "update_project": {
      const projectId = String(args.project_id ?? "");
      if (!projectId) return { ok: false, message: "project_id required" };
      const aspectRaw = args.target_aspect != null ? String(args.target_aspect) : undefined;
      if (aspectRaw && !VALID_ASPECTS.has(aspectRaw)) {
        return { ok: false, message: `invalid aspect "${aspectRaw}"` };
      }
      try {
        const project = await apiClient.updateProject(projectId, {
          name: typeof args.name === "string" ? args.name : undefined,
          targetAspect: aspectRaw,
          targetDurationSeconds: isFiniteNumber(args.target_duration_seconds)
            ? (args.target_duration_seconds as number)
            : undefined,
        });
        store.updateProject(project.id, project);
        return { ok: true, message: `project ${project.id} updated` };
      } catch (err) {
        return {
          ok: false,
          message: `update project failed: ${err instanceof Error ? err.message : String(err)}`,
        };
      }
    }

    case "delete_project": {
      const projectId = String(args.project_id ?? "");
      if (!projectId) return { ok: false, message: "project_id required" };
      if (args.confirm !== true) {
        return {
          ok: false,
          message: "delete_project requires confirm=true (destructive)",
        };
      }
      try {
        await apiClient.deleteProject(projectId);
        store.removeProject(projectId);
        return { ok: true, message: `project ${projectId} deleted` };
      } catch (err) {
        return {
          ok: false,
          message: `delete project failed: ${err instanceof Error ? err.message : String(err)}`,
        };
      }
    }

    case "export_timeline": {
      const assetId = store.activeAssetId ?? "";
      if (!assetId) return { ok: false, message: "asset_id required" };
      if (!timeline) return { ok: false, message: "no timeline yet" };
      try {
        const response = await apiClient.exportTimeline(assetId, timeline);
        store.setLastExportUrl(response.signed_url);
        return {
          ok: true,
          message: `export ready: ${response.duration_seconds.toFixed(2)}s, ${response.clip_count} clips`,
        };
      } catch (err) {
        return {
          ok: false,
          message: `export failed: ${err instanceof Error ? err.message : String(err)}`,
        };
      }
    }

    case "search": {
      const query = String(args.query ?? "").trim();
      if (!query) return { ok: false, message: "query required" };
      const assetId =
        typeof args.asset_id === "string" && args.asset_id ? args.asset_id : null;
      const limit = isFiniteNumber(args.limit) ? (args.limit as number) : 10;
      try {
        const response = await apiClient.search(query, assetId, limit);
        return {
          ok: true,
          message: `${response.hits.length} hit(s) for "${query}"`,
        };
      } catch (err) {
        return {
          ok: false,
          message: `search failed: ${err instanceof Error ? err.message : String(err)}`,
        };
      }
    }

    case "set_provider": {
      const provider = String(args.provider ?? "");
      if (!VALID_PROVIDERS.has(provider)) {
        return { ok: false, message: `invalid provider "${provider}"` };
      }
      store.setProvider(provider as LLMProvider);
      return { ok: true, message: `provider set to ${provider}` };
    }

    default:
      return { ok: false, message: `unknown tool: ${call.name}` };
  }
}

export async function executeToolCall(call: ToolCallEvent): Promise<ToolCallLog> {
  const base = { id: call.id, name: call.name, arguments: call.arguments };
  try {
    const result = await runTool(call);
    return { ...base, ...result };
  } catch (err) {
    return {
      ...base,
      ok: false,
      message: err instanceof Error ? err.message : String(err),
    };
  }
}
