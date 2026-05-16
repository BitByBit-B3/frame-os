import { z } from "zod";
import { useEditorStore } from "@/stores/editor-store";
import type { CrewStreamEvent, CrewRoleName, CrewPlanStep } from "@/types/crew";

const DEFAULT_BACKEND_URL = "http://localhost:30080";

const baseUrl =
  (import.meta.env.VITE_BACKEND_URL as string | undefined) ?? DEFAULT_BACKEND_URL;

const HealthSchema = z.object({
  status: z.string(),
  service: z.string(),
  env: z.string(),
  version: z.string(),
});
export type HealthStatus = z.infer<typeof HealthSchema>;

const ProviderModelsSchema = z.object({
  text: z.string(),
  embed: z.string(),
  vision: z.string(),
});
const ProviderStatusSchema = z.object({
  name: z.enum(["gemini", "local"]),
  available: z.boolean(),
  supports_video: z.boolean(),
  default_models: ProviderModelsSchema,
});
const ProvidersResponseSchema = z.object({
  default: z.string(),
  providers: z.array(ProviderStatusSchema),
});
export type ProviderStatus = z.infer<typeof ProviderStatusSchema>;
export type ProvidersResponse = z.infer<typeof ProvidersResponseSchema>;

const AssetKindSchema = z.enum(["video", "image", "audio"]);
export type AssetKind = z.infer<typeof AssetKindSchema>;

const AssetSummarySchema = z.object({
  asset_id: z.string(),
  filename: z.string(),
  size_bytes: z.number(),
  s3_key: z.string(),
  signed_url: z.string(),
  gemini_file_name: z.string().nullable(),
  duration_seconds: z.number().nullable(),
  content_type: z.string(),
  kind: AssetKindSchema.optional(),
});
type RawAssetSummary = z.infer<typeof AssetSummarySchema>;
export type AssetSummary = Omit<RawAssetSummary, "kind"> & { kind: AssetKind };

function normalizeAssetSummary(raw: RawAssetSummary): AssetSummary {
  return { ...raw, kind: raw.kind ?? "video" };
}

const TimelineSchema = z.object({
  duration: z.number(),
  tracks: z.array(z.any()),
  metadata: z.object({
    gemini_plan_id: z.string().nullish(),
    virality_score: z.number().nullish(),
    target_aspect: z.string(),
    target_duration: z.number().nullish(),
  }),
});

const AutoEditResponseSchema = z.object({
  timeline: TimelineSchema,
  analysis: z.object({
    asset_id: z.string(),
    duration_seconds: z.number(),
    segments: z.array(z.any()),
    chapters: z.array(z.any()),
    retention_curve: z.array(z.number()),
    heatmap: z.array(z.number()),
    music_mood: z.string(),
    virality_score: z.number(),
  }),
  stubbed: z.boolean(),
});
export type AutoEditResponse = z.infer<typeof AutoEditResponseSchema>;

const ExportResponseSchema = z.object({
  output_key: z.string(),
  signed_url: z.string(),
  duration_seconds: z.number(),
  clip_count: z.number(),
  caption_count: z.number().optional(),
});
export type ExportResponse = z.infer<typeof ExportResponseSchema>;

const IndexResponseSchema = z.object({
  asset_id: z.string(),
  frames_indexed: z.number(),
  transcript_segments_indexed: z.number(),
  duration_seconds: z.number(),
  sample: z.array(
    z.object({ kind: z.string(), timestamp: z.number(), text: z.string() }),
  ),
});
export type IndexResponse = z.infer<typeof IndexResponseSchema>;

const SearchHitSchema = z.object({
  asset_id: z.string(),
  timestamp: z.number(),
  end: z.number().nullable(),
  kind: z.string(),
  text: z.string(),
  score: z.number(),
});
export type SearchHit = z.infer<typeof SearchHitSchema>;

const SearchResponseSchema = z.object({
  query: z.string(),
  hits: z.array(SearchHitSchema),
});
export type SearchResponse = z.infer<typeof SearchResponseSchema>;

function authHeaders(): Record<string, string> {
  return { "X-LLM-Provider": useEditorStore.getState().provider };
}

async function getJSON<T>(path: string, schema: z.ZodSchema<T>): Promise<T> {
  const response = await fetch(`${baseUrl}${path}`, { headers: authHeaders() });
  if (!response.ok) throw new Error(`GET ${path} -> ${response.status}`);
  return schema.parse(await response.json());
}

async function postJSON<T>(
  path: string,
  body: unknown,
  schema: z.ZodSchema<T>,
): Promise<T> {
  const response = await fetch(`${baseUrl}${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...authHeaders() },
    body: JSON.stringify(body),
  });
  if (!response.ok) {
    const text = await response.text().catch(() => "");
    throw new Error(`POST ${path} -> ${response.status} ${text}`);
  }
  return schema.parse(await response.json());
}

async function uploadAsset(file: File): Promise<AssetSummary> {
  const form = new FormData();
  form.append("file", file);
  const response = await fetch(`${baseUrl}/assets`, {
    method: "POST",
    headers: authHeaders(),
    body: form,
  });
  if (!response.ok) {
    const text = await response.text().catch(() => "");
    throw new Error(`upload failed -> ${response.status} ${text}`);
  }
  return normalizeAssetSummary(AssetSummarySchema.parse(await response.json()));
}

export interface ToolCallEvent {
  id: string;
  name: string;
  arguments: Record<string, unknown>;
}

export interface ChatStreamChunk {
  delta?: string;
  toolCall?: ToolCallEvent;
  done?: boolean;
  provider?: string;
}

interface ChatStreamArgs {
  messages: Array<{ role: string; content: string }>;
  timeline?: unknown;
  assetId?: string | null;
}

export async function* streamChat(args: ChatStreamArgs): AsyncIterator<ChatStreamChunk> {
  let response: Response;
  try {
    response = await fetch(`${baseUrl}/chat`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "text/event-stream",
        ...authHeaders(),
      },
      body: JSON.stringify({
        messages: args.messages,
        timeline: args.timeline ?? null,
        asset_id: args.assetId ?? null,
      }),
    });
  } catch (err) {
    throw new Error(
      `network error reaching ${baseUrl}/chat (cors/csp/webview?): ${err instanceof Error ? err.message : String(err)}`,
    );
  }
  if (!response.ok) {
    const text = await response.text().catch(() => "");
    throw new Error(`chat ${response.status}: ${text || response.statusText}`);
  }
  if (!response.body) {
    throw new Error("chat returned no body (webview streaming unsupported?)");
  }
  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  while (true) {
    const { done, value } = await reader.read();
    if (done) {
      yield { done: true };
      return;
    }
    buffer += decoder.decode(value, { stream: true });
    const events = buffer.split("\n\n");
    buffer = events.pop() ?? "";
    for (const event of events) {
      const lines = event.split("\n");
      const eventName = lines.find((l) => l.startsWith("event: "))?.slice(7);
      const dataLine = lines.find((l) => l.startsWith("data: "));
      if (!dataLine) continue;
      try {
        const json = JSON.parse(dataLine.slice(6));
        if (eventName === "provider") {
          yield { provider: json.name };
        } else if (json.type === "text-delta") {
          yield { delta: json.delta };
        } else if (json.type === "tool-call") {
          yield {
            toolCall: {
              id: json.tool_call.id,
              name: json.tool_call.name,
              arguments: json.tool_call.arguments ?? {},
            },
          };
        } else if (json.type === "done") {
          yield { done: true };
          return;
        }
      } catch {
        continue;
      }
    }
  }
}

interface CrewStreamArgs {
  messages: Array<{ role: string; content: string }>;
  timeline?: unknown;
  assetId?: string | null;
}

export async function* streamCrew(
  args: CrewStreamArgs,
): AsyncIterator<CrewStreamEvent> {
  let response: Response;
  try {
    response = await fetch(`${baseUrl}/crew`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "text/event-stream",
        ...authHeaders(),
      },
      body: JSON.stringify({
        messages: args.messages,
        timeline: args.timeline ?? null,
        asset_id: args.assetId ?? null,
      }),
    });
  } catch (err) {
    throw new Error(
      `network error reaching ${baseUrl}/crew (cors/csp/webview?): ${err instanceof Error ? err.message : String(err)}`,
    );
  }
  if (!response.ok) {
    const text = await response.text().catch(() => "");
    throw new Error(`crew ${response.status}: ${text || response.statusText}`);
  }
  if (!response.body) {
    throw new Error("crew returned no body (webview streaming unsupported?)");
  }
  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  while (true) {
    const { done, value } = await reader.read();
    if (done) return;
    buffer += decoder.decode(value, { stream: true });
    const events = buffer.split("\n\n");
    buffer = events.pop() ?? "";
    for (const event of events) {
      const lines = event.split("\n");
      const eventName = lines.find((l) => l.startsWith("event: "))?.slice(7);
      const dataLine = lines.find((l) => l.startsWith("data: "));
      if (!dataLine || !eventName) continue;
      let json: Record<string, unknown>;
      try {
        json = JSON.parse(dataLine.slice(6)) as Record<string, unknown>;
      } catch {
        continue;
      }
      const parsed = parseCrewEvent(eventName, json);
      if (parsed) yield parsed;
      if (parsed?.type === "crew-done") return;
    }
  }
}

function parseCrewEvent(
  eventName: string,
  payload: Record<string, unknown>,
): CrewStreamEvent | null {
  switch (eventName) {
    case "provider":
      return { type: "provider", provider: String(payload.name ?? "") };
    case "agent-start":
      return {
        type: "agent-start",
        role: String(payload.role ?? "") as CrewRoleName,
        label: String(payload.label ?? ""),
        goal: String(payload.goal ?? ""),
      };
    case "agent-thinking":
      return {
        type: "agent-thinking",
        role: String(payload.role ?? "") as CrewRoleName,
        delta: String(payload.delta ?? ""),
      };
    case "tool-call": {
      const tc = (payload.tool_call ?? {}) as Record<string, unknown>;
      return {
        type: "tool-call",
        role: String(payload.role ?? "") as CrewRoleName,
        toolCall: {
          id: String(tc.id ?? crypto.randomUUID()),
          name: String(tc.name ?? ""),
          arguments: (tc.arguments ?? {}) as Record<string, unknown>,
        },
      };
    }
    case "agent-done":
      return {
        type: "agent-done",
        role: String(payload.role ?? "") as CrewRoleName,
        summary: String(payload.summary ?? ""),
        plan: Array.isArray(payload.plan)
          ? (payload.plan as CrewPlanStep[])
          : undefined,
      };
    case "crew-done":
      return { type: "crew-done", summary: String(payload.summary ?? "") };
    default:
      return null;
  }
}

export const apiClient = {
  baseUrl,
  health: () => getJSON("/health", HealthSchema),
  providers: () => getJSON("/providers", ProvidersResponseSchema),
  uploadAsset,
  listAssets: async (): Promise<AssetSummary[]> =>
    (await getJSON("/assets", z.array(AssetSummarySchema))).map(
      normalizeAssetSummary,
    ),
  autoEdit: (assetId: string, goal: string) =>
    postJSON("/auto-edit", { asset_id: assetId, goal }, AutoEditResponseSchema),
  exportTimeline: (assetId: string, timeline: unknown) =>
    postJSON("/export", { asset_id: assetId, timeline }, ExportResponseSchema),
  indexAsset: (
    assetId: string,
    options: { frameIntervalSeconds?: number; includeFrames?: boolean } = {},
  ) =>
    postJSON(
      "/index",
      {
        asset_id: assetId,
        frame_interval_seconds: options.frameIntervalSeconds ?? 5.0,
        include_frames: options.includeFrames ?? false,
      },
      IndexResponseSchema,
    ),
  search: (query: string, assetId?: string | null, limit = 10) =>
    postJSON(
      "/search",
      { query, asset_id: assetId ?? null, limit },
      SearchResponseSchema,
    ),
  streamChat,
  streamCrew,
};
