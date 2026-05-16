import { test, expect } from "@playwright/test";
import {
  BACKEND,
  apiCreateProject,
  apiListProjects,
  backendAvailable,
  gotoSplash,
} from "./helpers";

test.describe("Projects API + UI refresh", () => {
  test.beforeEach(async ({ request }) => {
    test.skip(!(await backendAvailable(request)), "backend offline");
  });

  test("POST /projects creates a project and returns 201", async ({
    request,
  }) => {
    const name = `e2e-create-${Date.now()}`;
    const created = await apiCreateProject(request, name);
    expect(created.id).toBeTruthy();
    expect(created.name).toBe(name);
    expect(created.target_aspect).toBe("16:9");
    expect(created.asset_count).toBe(0);
  });

  test("GET /projects lists created project", async ({ request }) => {
    const name = `e2e-list-${Date.now()}`;
    const created = await apiCreateProject(request, name);
    const all = await apiListProjects(request);
    const match = all.find((p) => p.id === created.id);
    expect(match).toBeTruthy();
    expect(match?.name).toBe(name);
  });

  test("PATCH /projects updates fields", async ({ request }) => {
    const created = await apiCreateProject(request, `e2e-patch-${Date.now()}`);
    const renamed = `${created.name}-renamed`;
    const response = await request.patch(`${BACKEND}/projects/${created.id}`, {
      data: { name: renamed, target_aspect: "9:16" },
    });
    expect(response.status()).toBe(200);
    const body = (await response.json()) as {
      name: string;
      target_aspect: string;
    };
    expect(body.name).toBe(renamed);
    expect(body.target_aspect).toBe("9:16");
  });

  test("DELETE /projects removes from list", async ({ request }) => {
    const created = await apiCreateProject(request, `e2e-delete-${Date.now()}`);
    const del = await request.delete(`${BACKEND}/projects/${created.id}`);
    expect(del.status()).toBe(204);
    const after = await apiListProjects(request);
    expect(after.find((p) => p.id === created.id)).toBeUndefined();
  });

  test("frontend splash refreshes list after API project creation", async ({
    page,
    request,
  }) => {
    const created = await apiCreateProject(request, `e2e-splash-${Date.now()}`);
    await gotoSplash(page);
    await expect(
      page.getByRole("button", { name: new RegExp(created.name) }),
    ).toBeVisible({ timeout: 5_000 });
  });

  test("blank name returns 400", async ({ request }) => {
    const response = await request.post(`${BACKEND}/projects`, {
      data: { name: "   ", target_aspect: "16:9" },
    });
    expect(response.status()).toBe(400);
  });
});
