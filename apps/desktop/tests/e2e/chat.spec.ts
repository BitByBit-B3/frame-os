import { test, expect, type APIRequestContext, type Page } from "@playwright/test";
import { apiCreateProject, backendAvailable, gotoSplash } from "./helpers";

async function enterEditor(page: Page, request: APIRequestContext) {
  const created = await apiCreateProject(request, `chat-${Date.now()}`);
  await gotoSplash(page);
  const projectButton = page.getByRole("button", {
    name: new RegExp(created.name),
  });
  await expect(projectButton).toBeVisible({ timeout: 5_000 });
  await projectButton.click();
  await expect(
    page.getByRole("button", { name: "Chat" }).first(),
  ).toBeVisible();
}

test.describe("Chat panel", () => {
  test.beforeEach(async ({ request }) => {
    test.skip(!(await backendAvailable(request)), "backend offline");
  });

  test("empty state shows 'How should we edit this?' headline", async ({
    page,
    request,
  }) => {
    await enterEditor(page, request);
    await expect(
      page.getByText("How should we edit this?", { exact: true }),
    ).toBeVisible();
    await expect(
      page.getByText(/Drop a clip, then tell me what you want/),
    ).toBeVisible();
  });

  test("try-one suggestions render four prompt buttons", async ({
    page,
    request,
  }) => {
    await enterEditor(page, request);
    for (const prompt of [
      "Auto-edit a 60-sec viral hook",
      "Find the funniest moment",
      "Add captions in viral style",
      "Generate b-roll for the intro",
    ]) {
      await expect(
        page.getByRole("button", { name: prompt, exact: true }),
      ).toBeVisible();
    }
  });

  test("typing in chat input echoes back the value", async ({
    page,
    request,
  }) => {
    await enterEditor(page, request);
    const input = page
      .getByPlaceholder(/upload \+ select a video first|try:/)
      .first();
    await input.fill("highlight the best 10 seconds");
    await expect(input).toHaveValue("highlight the best 10 seconds");
  });

  test("Crew mode toggle (icon button) flips when clicked", async ({
    page,
    request,
  }) => {
    await enterEditor(page, request);
    const crewBtn = page
      .locator("button[title*='Crew mode']")
      .first();
    await expect(crewBtn).toBeVisible();
    const beforeTitle = await crewBtn.getAttribute("title");
    expect(beforeTitle).toMatch(/Crew mode/);
    await crewBtn.click();
    const afterTitle = await crewBtn.getAttribute("title");
    expect(afterTitle).toMatch(/Crew mode/);
    expect(afterTitle).not.toBe(beforeTitle);
  });

  test("AI tools button opens the popover with 20 actions across 5 categories", async ({
    page,
    request,
  }) => {
    await enterEditor(page, request);
    const aiToolsIcon = page.locator("button[title='AI tools']").first();
    await expect(aiToolsIcon).toBeVisible();
    await aiToolsIcon.click();
    await expect(page.getByText("20 actions")).toBeVisible({ timeout: 3_000 });
    for (const cat of ["Auto", "Color", "Generate", "Audio", "Captions"]) {
      await expect(
        page.getByText(cat, { exact: true }).first(),
      ).toBeVisible();
    }
    const actions = [
      "Auto-edit",
      "Find viral hook",
      "Remove silences",
      "Auto-reframe",
      "Chapter markers",
      "Auto color grade",
      "Match from reference",
      "Suggest LUTs",
      "Generate b-roll",
      "Thumbnail studio",
      "Generate music",
      "Generate SFX",
      "Enhance speech",
      "Auto-duck music",
      "Translate captions",
      "Voice dub",
      "Re-style captions",
      "Cut by transcript",
      "Export SRT/VTT",
    ];
    for (const action of actions) {
      await expect(
        page.getByText(action, { exact: true }).first(),
      ).toBeVisible();
    }
  });

  test("right-rail tabs render Chat / Inspector / Effects", async ({
    page,
    request,
  }) => {
    await enterEditor(page, request);
    for (const tab of ["Chat", "Inspector", "Effects"]) {
      await expect(
        page.getByRole("button", { name: tab, exact: true }).first(),
      ).toBeVisible();
    }
  });
});
