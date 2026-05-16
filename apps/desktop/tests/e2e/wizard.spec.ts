import { test, expect } from "@playwright/test";
import { backendAvailable, gotoWizard } from "./helpers";

test.describe("Wizard view", () => {
  test.beforeEach(async ({ request }) => {
    test.skip(!(await backendAvailable(request)), "backend offline");
  });

  test("step 1 (Drop) renders headline + dropzone + Use sample CTA", async ({
    page,
  }) => {
    await gotoWizard(page);
    await expect(
      page.getByRole("heading", { name: "Drop a video" }),
    ).toBeVisible();
    await expect(page.getByText("Drop a video file")).toBeVisible();
    await expect(page.getByRole("button", { name: "Use sample" })).toBeVisible();
    await expect(page.getByText("Pick a file")).toBeVisible();
  });

  test("3-step footer renders Drop / Goal / Analyze", async ({ page }) => {
    await gotoWizard(page);
    const footer = page.locator("footer");
    await expect(footer.getByText("Drop")).toBeVisible();
    await expect(footer.getByText("Goal")).toBeVisible();
    await expect(footer.getByText("Analyze")).toBeVisible();
  });

  test("Use sample advances to step 2 (Goal) with chip grid", async ({
    page,
  }) => {
    await gotoWizard(page);
    await page.getByRole("button", { name: "Use sample" }).click();
    await expect(
      page.getByRole("heading", { name: "What are you trying to make?" }),
    ).toBeVisible();
    for (const chip of [
      "60-sec viral hook",
      "5-min YouTube cut",
      "3 short-form clips",
      "Podcast highlights",
      "Just edit manually",
    ]) {
      await expect(page.getByText(chip).first()).toBeVisible();
    }
  });

  test("clicking a goal chip selects it and shows in description", async ({
    page,
  }) => {
    await gotoWizard(page);
    await page.getByRole("button", { name: "Use sample" }).click();
    await page.getByText("3 short-form clips").click();
    await expect(
      page.getByText(/Goal:.*3 short-form clips/),
    ).toBeVisible();
  });

  test("freeform goal textarea overrides chip in description", async ({
    page,
  }) => {
    await gotoWizard(page);
    await page.getByRole("button", { name: "Use sample" }).click();
    await page.getByPlaceholder("or type your own goal").fill("only the cat parts");
    await expect(
      page.getByText(/Goal:.*only the cat parts/),
    ).toBeVisible();
  });

  test("Back returns to step 1, Start advances to Analyze", async ({ page }) => {
    await gotoWizard(page);
    await page.getByRole("button", { name: "Use sample" }).click();
    await page.getByRole("button", { name: "Back" }).click();
    await expect(
      page.getByRole("heading", { name: "Drop a video" }),
    ).toBeVisible();
    await page.getByRole("button", { name: "Use sample" }).click();
    await page.getByRole("button", { name: /Start/ }).click();
    await expect(
      page.getByRole("heading", { name: "Gemini is watching your footage" }),
    ).toBeVisible();
    await expect(page.getByText("Live insights")).toBeVisible();
  });

  test("Cancel returns to splash", async ({ page }) => {
    await gotoWizard(page);
    await page.getByRole("button", { name: /Cancel/ }).click();
    await expect(
      page.getByRole("heading", { name: "Open a project" }),
    ).toBeVisible();
  });
});
