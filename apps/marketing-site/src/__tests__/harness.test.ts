import { describe, it, expect } from "vitest";

describe("test harness", () => {
  it("provides happy-dom globals", () => {
    expect(typeof document).toBe("object");
  });
});
