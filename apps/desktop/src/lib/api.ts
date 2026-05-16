import { z } from "zod";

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

async function get<T>(path: string, schema: z.ZodSchema<T>): Promise<T> {
  const response = await fetch(`${baseUrl}${path}`);
  if (!response.ok) {
    throw new Error(`GET ${path} → ${response.status} ${response.statusText}`);
  }
  return schema.parse(await response.json());
}

export const apiClient = {
  baseUrl,
  health: () => get("/health", HealthSchema),
};
