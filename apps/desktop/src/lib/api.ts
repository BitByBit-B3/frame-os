import { z } from "zod";
import { useEditorStore } from "@/stores/editor-store";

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

function authHeaders(): HeadersInit {
  return { "X-LLM-Provider": useEditorStore.getState().provider };
}

async function get<T>(path: string, schema: z.ZodSchema<T>): Promise<T> {
  const response = await fetch(`${baseUrl}${path}`, { headers: authHeaders() });
  if (!response.ok) {
    throw new Error(`GET ${path} -> ${response.status} ${response.statusText}`);
  }
  return schema.parse(await response.json());
}

export const apiClient = {
  baseUrl,
  health: () => get("/health", HealthSchema),
  providers: () => get("/providers", ProvidersResponseSchema),
};
