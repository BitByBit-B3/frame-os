import { type APIRequestContext, type Page, expect } from "@playwright/test";
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

export const BACKEND = "http://localhost:30080";
export const FRONTEND = "http://localhost:1420";
export const SAMPLE_MP4 = resolve(__dirname, "../fixtures/sample.mp4");

export interface UploadedAsset {
  asset_id: string;
  filename: string;
  size_bytes: number;
  signed_url: string;
  content_type: string;
  kind: "video" | "image" | "audio";
  gemini_file_name: string | null;
  duration_seconds: number | null;
  s3_key: string;
}

export interface CreatedProject {
  id: string;
  name: string;
  created_at: string;
  updated_at: string;
  target_aspect: string;
  target_duration_seconds: number | null;
  asset_count: number;
}

export async function backendAvailable(
  request: APIRequestContext,
): Promise<boolean> {
  try {
    const response = await request.get(`${BACKEND}/health`, { timeout: 3000 });
    return response.ok();
  } catch {
    return false;
  }
}

async function clearEditorStorage(): Promise<void> {
  try {
    window.localStorage.removeItem("frameos-editor");
  } catch {
    return;
  }
}

export async function gotoSplash(page: Page): Promise<void> {
  await page.addInitScript(clearEditorStorage);
  await page.goto(FRONTEND);
  await expect(
    page.getByRole("heading", { name: "Open a project" }),
  ).toBeVisible({ timeout: 10_000 });
}

export async function gotoWizard(page: Page): Promise<void> {
  await gotoSplash(page);
  await page.getByRole("button", { name: /New project/ }).click();
  await expect(
    page.getByRole("heading", { name: "Drop a video" }),
  ).toBeVisible({ timeout: 5_000 });
}

export async function gotoEditor(
  page: Page,
  projectId: string | null = null,
): Promise<void> {
  const effectiveId = projectId ?? "fixture-editor";
  await page.addInitScript((id) => {
    const project = {
      id,
      name: "smoke-editor",
      createdAt: Date.now(),
      updatedAt: Date.now(),
      targetAspect: "16:9",
    };
    const payload = {
      state: {
        provider: "gemini",
        projects: [project],
        activeProjectId: null,
      },
      version: 0,
    };
    window.localStorage.setItem("frameos-editor", JSON.stringify(payload));
  }, effectiveId);
  await page.goto(FRONTEND);
  await page.getByRole("button", { name: "smoke-editor" }).click();
  await expect(page.getByRole("heading", { name: "Assets" })).toBeVisible({
    timeout: 5_000,
  });
}

export async function apiCreateProject(
  request: APIRequestContext,
  name: string,
  targetAspect: string = "16:9",
): Promise<CreatedProject> {
  const response = await request.post(`${BACKEND}/projects`, {
    data: { name, target_aspect: targetAspect },
  });
  expect(response.status()).toBe(201);
  return (await response.json()) as CreatedProject;
}

export async function apiListProjects(
  request: APIRequestContext,
): Promise<CreatedProject[]> {
  const response = await request.get(`${BACKEND}/projects`);
  expect(response.status()).toBe(200);
  return (await response.json()) as CreatedProject[];
}

export const TEST_PROJECT_PATTERN =
  /^(timeline|splash|smoke|e2e|editor-shell|chat|assets|wizard|broll|thumb|aspect|generation|smoke-test|smoke-recent|splash-alpha|splash-beta|splash-recent)-/;

export async function apiDeleteProject(
  request: APIRequestContext,
  id: string,
): Promise<void> {
  const response = await request.delete(`${BACKEND}/projects/${id}`);
  if (response.status() !== 204 && response.status() !== 404) {
    throw new Error(`delete ${id} -> ${response.status()}`);
  }
}

export async function cleanupTestProjects(
  request: APIRequestContext,
): Promise<number> {
  if (!(await backendAvailable(request))) return 0;
  const all = await apiListProjects(request);
  const targets = all.filter((p) => TEST_PROJECT_PATTERN.test(p.name));
  let removed = 0;
  for (const p of targets) {
    try {
      await apiDeleteProject(request, p.id);
      removed += 1;
    } catch {
      continue;
    }
  }
  return removed;
}

export async function apiUploadAsset(
  request: APIRequestContext,
  filename: string,
  mime: string,
  body: Buffer,
  projectId: string | null = null,
): Promise<UploadedAsset> {
  const multipart: Record<string, { name: string; mimeType: string; buffer: Buffer } | string> = {
    file: { name: filename, mimeType: mime, buffer: body },
  };
  if (projectId) multipart.project_id = projectId;
  const response = await request.post(`${BACKEND}/assets`, { multipart });
  expect(response.status()).toBe(201);
  return (await response.json()) as UploadedAsset;
}

export async function apiSmallestAsset(
  request: APIRequestContext,
): Promise<UploadedAsset | null> {
  const response = await request.get(`${BACKEND}/assets`);
  expect(response.status()).toBe(200);
  const items = (await response.json()) as UploadedAsset[];
  const videos = items.filter((a) => a.kind === "video");
  if (videos.length === 0) return null;
  return videos.reduce((a, b) => (a.size_bytes < b.size_bytes ? a : b));
}

export function readSample(): Buffer {
  return readFileSync(SAMPLE_MP4);
}
