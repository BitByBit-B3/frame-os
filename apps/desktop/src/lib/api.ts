import { z } from "zod";
import { useEditorStore, type PinnedRef } from "@/stores/editor-store";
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

const ProjectSchema = z.object({
  id: z.string(),
  name: z.string(),
  created_at: z.union([z.number(), z.string()]),
  updated_at: z.union([z.number(), z.string()]).nullish(),
  target_aspect: z.string().default("16:9"),
  target_duration_seconds: z.number().nullish(),
  asset_count: z.number().nullish(),
});
type RawProject = z.infer<typeof ProjectSchema>;
export interface ProjectDTO {
  id: string;
  name: string;
  createdAt: number;
  updatedAt?: number;
  targetAspect: string;
  durationSeconds?: number | null;
  assetCount?: number;
}

function toProjectDTO(raw: RawProject): ProjectDTO {
  const createdAt =
    typeof raw.created_at === "number"
      ? raw.created_at
      : Date.parse(raw.created_at) || Date.now();
  const updatedAt =
    raw.updated_at == null
      ? undefined
      : typeof raw.updated_at === "number"
        ? raw.updated_at
        : Date.parse(raw.updated_at) || createdAt;
  return {
    id: raw.id,
    name: raw.name,
    createdAt,
    updatedAt,
    targetAspect: raw.target_aspect ?? "16:9",
    durationSeconds: raw.target_duration_seconds ?? null,
    assetCount: raw.asset_count ?? 0,
  };
}

interface CreateProjectInput {
  name: string;
  targetAspect?: string;
  targetDurationSeconds?: number | null;
}

interface UpdateProjectPatch {
  name?: string;
  targetAspect?: string;
  targetDurationSeconds?: number | null;
}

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
  metadata: z
    .object({
      gemini_plan_id: z.string().nullish(),
      virality_score: z.number().nullish(),
      target_aspect: z.string(),
      target_duration: z.number().nullish(),
    })
    .passthrough(),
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

const TimelineMarkerSchema = z.object({
  frame: z.number(),
  name: z.string(),
  color: z.enum(["blue", "green", "yellow", "purple", "red"]).optional(),
});

const ChapterSchema = z
  .object({
    title: z.string().optional(),
    start: z.number().optional(),
    end: z.number().optional(),
    start_seconds: z.number().optional(),
    end_seconds: z.number().optional(),
  })
  .passthrough();
export type Chapter = z.infer<typeof ChapterSchema>;

const ViralHookResponseSchema = z.object({
  timeline: TimelineSchema,
  start_seconds: z.number(),
  end_seconds: z.number(),
  score: z.number(),
  reason: z.string(),
  stubbed: z.boolean(),
});
export type ViralHookResponse = z.infer<typeof ViralHookResponseSchema>;

const RemoveSilencesResponseSchema = z.object({
  timeline: TimelineSchema,
  removed_seconds: z.number(),
  num_silences: z.number(),
  stubbed: z.boolean(),
});
export type RemoveSilencesResponse = z.infer<typeof RemoveSilencesResponseSchema>;

const AutoReframeResponseSchema = z.object({
  timeline: TimelineSchema,
  stubbed: z.boolean(),
});
export type AutoReframeResponse = z.infer<typeof AutoReframeResponseSchema>;

const ChaptersResponseSchema = z.object({
  markers: z.array(TimelineMarkerSchema),
  chapters: z.array(ChapterSchema),
  stubbed: z.boolean(),
});
export type ChaptersResponse = z.infer<typeof ChaptersResponseSchema>;

const ExportResponseSchema = z.object({
  output_key: z.string(),
  signed_url: z.string(),
  duration_seconds: z.number(),
  clip_count: z.number(),
  caption_count: z.number().optional(),
});
export type ExportResponse = z.infer<typeof ExportResponseSchema>;

const CaptionSchema = z.object({
  text: z.string(),
  start: z.number(),
  end: z.number(),
  style: z.enum(["default", "highlight", "viral", "bg"]).default("default"),
});
export type CaptionDTO = z.infer<typeof CaptionSchema>;

export const CAPTION_RESTYLE_STYLES = [
  "mrbeast",
  "submagic",
  "casual",
  "documentary",
  "viral",
  "minimal",
] as const;
export type CaptionRestyleStyle = (typeof CAPTION_RESTYLE_STYLES)[number];

const RestyleCaptionsResponseSchema = z.object({
  captions: z.array(CaptionSchema),
  stubbed: z.boolean(),
});
export type RestyleCaptionsResponse = z.infer<typeof RestyleCaptionsResponseSchema>;

export interface RestyleCaptionsRequest {
  captions: CaptionDTO[];
  style: CaptionRestyleStyle;
}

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

function authHeaders(forceProvider?: "gemini" | "local"): Record<string, string> {
  return {
    "X-LLM-Provider": forceProvider ?? useEditorStore.getState().provider,
  };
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
  forceProvider?: "gemini" | "local",
): Promise<T> {
  const response = await fetch(`${baseUrl}${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...authHeaders(forceProvider) },
    body: JSON.stringify(body),
  });
  if (!response.ok) {
    const text = await response.text().catch(() => "");
    throw new Error(`POST ${path} -> ${response.status} ${text}`);
  }
  return schema.parse(await response.json());
}

async function uploadAsset(
  file: File,
  options: { projectId?: string | null } = {},
): Promise<AssetSummary> {
  const form = new FormData();
  form.append("file", file);
  if (options.projectId) {
    form.append("project_id", options.projectId);
  }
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

async function listProjects(): Promise<ProjectDTO[]> {
  const response = await fetch(`${baseUrl}/projects`, { headers: authHeaders() });
  if (response.status === 404) return [];
  if (!response.ok) throw new Error(`GET /projects -> ${response.status}`);
  const payload = await response.json();
  if (!Array.isArray(payload)) return [];
  return payload.map((row: unknown) => toProjectDTO(ProjectSchema.parse(row)));
}

async function createProject(input: CreateProjectInput): Promise<ProjectDTO> {
  const response = await fetch(`${baseUrl}/projects`, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...authHeaders() },
    body: JSON.stringify({
      name: input.name,
      target_aspect: input.targetAspect ?? "16:9",
      target_duration_seconds: input.targetDurationSeconds ?? null,
    }),
  });
  if (!response.ok) {
    const text = await response.text().catch(() => "");
    throw new Error(`POST /projects -> ${response.status} ${text}`);
  }
  return toProjectDTO(ProjectSchema.parse(await response.json()));
}

async function getProject(id: string): Promise<ProjectDTO> {
  const response = await fetch(`${baseUrl}/projects/${id}`, { headers: authHeaders() });
  if (!response.ok) throw new Error(`GET /projects/${id} -> ${response.status}`);
  return toProjectDTO(ProjectSchema.parse(await response.json()));
}

async function updateProject(id: string, patch: UpdateProjectPatch): Promise<ProjectDTO> {
  const response = await fetch(`${baseUrl}/projects/${id}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json", ...authHeaders() },
    body: JSON.stringify({
      name: patch.name,
      target_aspect: patch.targetAspect,
      target_duration_seconds: patch.targetDurationSeconds,
    }),
  });
  if (!response.ok) {
    const text = await response.text().catch(() => "");
    throw new Error(`PATCH /projects/${id} -> ${response.status} ${text}`);
  }
  return toProjectDTO(ProjectSchema.parse(await response.json()));
}

async function deleteProject(id: string): Promise<void> {
  const response = await fetch(`${baseUrl}/projects/${id}`, {
    method: "DELETE",
    headers: authHeaders(),
  });
  if (!response.ok && response.status !== 404) {
    throw new Error(`DELETE /projects/${id} -> ${response.status}`);
  }
}

async function listProjectAssets(projectId: string): Promise<AssetSummary[]> {
  const response = await fetch(`${baseUrl}/projects/${projectId}/assets`, {
    headers: authHeaders(),
  });
  if (response.status === 404) return [];
  if (!response.ok) {
    throw new Error(`GET /projects/${projectId}/assets -> ${response.status}`);
  }
  const payload = await response.json();
  if (!Array.isArray(payload)) return [];
  return payload.map((row: unknown) =>
    normalizeAssetSummary(AssetSummarySchema.parse(row)),
  );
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
  pinnedRefs?: PinnedRef[];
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
        pinned_refs: args.pinnedRefs ?? [],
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
  pinnedRefs?: PinnedRef[];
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
        pinned_refs: args.pinnedRefs ?? [],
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

const GenerateImageResponseSchema = z.object({
  asset_id: z.string(),
  signed_url: z.string(),
  filename: z.string().optional(),
  duration_seconds: z.number().nullable().optional(),
  content_type: z.string().optional(),
  width: z.number().optional(),
  height: z.number().optional(),
});
export type GenerateImageResponse = z.infer<typeof GenerateImageResponseSchema>;

const GenerateVideoResponseSchema = z.object({
  asset_id: z.string(),
  signed_url: z.string(),
  filename: z.string().optional(),
  duration_seconds: z.number().nullable().optional(),
  content_type: z.string().optional(),
});
export type GenerateVideoResponse = z.infer<typeof GenerateVideoResponseSchema>;

const GenerateMusicResponseSchema = z.object({
  asset_id: z.string(),
  signed_url: z.string(),
  filename: z.string().optional(),
  duration_seconds: z.number().nullable().optional(),
  content_type: z.string().optional(),
});
export type GenerateMusicResponse = z.infer<typeof GenerateMusicResponseSchema>;

const GenerateSfxResponseSchema = z.object({
  asset_id: z.string(),
  signed_url: z.string(),
  filename: z.string().optional(),
  duration_seconds: z.number().nullable().optional(),
  content_type: z.string().optional(),
});
export type GenerateSfxResponse = z.infer<typeof GenerateSfxResponseSchema>;

export interface GenerateImageRequest {
  prompt: string;
  width?: number;
  height?: number;
  project_id?: string;
}

export interface GenerateVideoRequest {
  prompt: string;
  seed_image_url?: string;
  duration_seconds?: number;
  project_id?: string;
}

export interface GenerateMusicRequest {
  prompt: string;
  duration_seconds?: number;
  project_id?: string;
}

export interface GenerateSfxRequest {
  prompt: string;
  duration_seconds?: number;
  project_id?: string;
}

async function generateImage(
  req: GenerateImageRequest,
): Promise<GenerateImageResponse> {
  return postJSON("/generate/image", req, GenerateImageResponseSchema, "gemini");
}

async function generateVideo(
  req: GenerateVideoRequest,
): Promise<GenerateVideoResponse> {
  return postJSON("/generate/video", req, GenerateVideoResponseSchema, "gemini");
}

async function generateMusic(
  req: GenerateMusicRequest,
): Promise<GenerateMusicResponse> {
  return postJSON("/generate/music", req, GenerateMusicResponseSchema, "gemini");
}

async function generateSfx(
  req: GenerateSfxRequest,
): Promise<GenerateSfxResponse> {
  return postJSON("/generate/sfx", req, GenerateSfxResponseSchema, "gemini");
}

export const apiClient = {
  baseUrl,
  health: () => getJSON("/health", HealthSchema),
  providers: () => getJSON("/providers", ProvidersResponseSchema),
  uploadAsset,
  listProjects,
  createProject,
  getProject,
  updateProject,
  deleteProject,
  listProjectAssets,
  listAssets: async (): Promise<AssetSummary[]> =>
    (await getJSON("/assets", z.array(AssetSummarySchema))).map(
      normalizeAssetSummary,
    ),
  autoEdit: (assetId: string, goal: string) =>
    postJSON("/auto-edit", { asset_id: assetId, goal }, AutoEditResponseSchema),
  appendAutoEdit: (
    assetId: string,
    timeline: unknown,
    options: { goal?: string; projectId?: string | null } = {},
  ) =>
    postJSON(
      "/auto-edit/append",
      {
        asset_id: assetId,
        timeline,
        goal: options.goal ?? "append best clips",
        project_id: options.projectId ?? null,
      },
      AutoEditResponseSchema,
    ),
  findViralHook: (
    assetId: string,
    options: { projectId?: string | null; windowSeconds?: number } = {},
  ) =>
    postJSON(
      "/auto/viral-hook",
      {
        asset_id: assetId,
        project_id: options.projectId ?? null,
        window_seconds: options.windowSeconds ?? 60,
      },
      ViralHookResponseSchema,
    ),
  removeSilences: (
    assetId: string,
    timeline: unknown,
    options: { keepMs?: number; thresholdMs?: number } = {},
  ) =>
    postJSON(
      "/auto/remove-silences",
      {
        asset_id: assetId,
        timeline,
        keep_ms: options.keepMs ?? 200,
        threshold_ms: options.thresholdMs ?? 350,
      },
      RemoveSilencesResponseSchema,
    ),
  autoReframe: (
    assetId: string,
    timeline: unknown,
    options: { targetAspect?: string } = {},
  ) =>
    postJSON(
      "/auto/reframe",
      {
        asset_id: assetId,
        timeline,
        target_aspect: options.targetAspect ?? "9:16",
      },
      AutoReframeResponseSchema,
    ),
  generateChapters: (
    assetId: string,
    options: { projectId?: string | null } = {},
  ) =>
    postJSON(
      "/auto/chapters",
      {
        asset_id: assetId,
        project_id: options.projectId ?? null,
      },
      ChaptersResponseSchema,
    ),
  getAsset: async (assetId: string): Promise<AssetSummary | null> => {
    const response = await fetch(`${baseUrl}/assets/${encodeURIComponent(assetId)}`, {
      headers: authHeaders(),
    });
    if (response.status === 404) return null;
    if (!response.ok) {
      throw new Error(`GET /assets/${assetId} -> ${response.status}`);
    }
    return normalizeAssetSummary(AssetSummarySchema.parse(await response.json()));
  },
  getProjectTimeline: async (projectId: string): Promise<unknown> => {
    const response = await fetch(
      `${baseUrl}/projects/${encodeURIComponent(projectId)}/timeline`,
      { headers: authHeaders() },
    );
    if (response.status === 404) return null;
    if (!response.ok) {
      throw new Error(`GET /projects/${projectId}/timeline -> ${response.status}`);
    }
    const data = (await response.json()) as { timeline: unknown };
    if (!data.timeline || (typeof data.timeline === "object" && Object.keys(data.timeline as object).length === 0)) {
      return null;
    }
    return data.timeline;
  },
  saveProjectTimeline: async (projectId: string, timeline: unknown): Promise<void> => {
    const response = await fetch(
      `${baseUrl}/projects/${encodeURIComponent(projectId)}/timeline`,
      {
        method: "PUT",
        headers: { "Content-Type": "application/json", ...authHeaders() },
        body: JSON.stringify({ timeline }),
      },
    );
    if (!response.ok) {
      throw new Error(`PUT /projects/${projectId}/timeline -> ${response.status}`);
    }
  },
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
  generateImage,
  generateVideo,
  generateMusic,
  generateSfx,
  restyleCaptions: (req: RestyleCaptionsRequest) =>
    postJSON("/captions/restyle", req, RestyleCaptionsResponseSchema),
};
