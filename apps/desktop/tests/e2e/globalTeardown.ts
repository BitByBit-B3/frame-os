import { request as playwrightRequest } from "@playwright/test";
import { BACKEND, cleanupTestProjects } from "./helpers";

export default async function globalTeardown(): Promise<void> {
  const context = await playwrightRequest.newContext({ baseURL: BACKEND });
  try {
    const removed = await cleanupTestProjects(context);
    if (removed > 0) {
      console.log(`globalTeardown removed ${removed} test projects`);
    }
  } finally {
    await context.dispose();
  }
}
