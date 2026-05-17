import { describe, it, expect, vi, beforeEach } from "vitest";
import { detectCapability, type Capability } from "./capability";

describe("detectCapability", () => {
  beforeEach(() => {
    vi.unstubAllGlobals();
  });

  it("returns canvas path on a modern desktop", () => {
    vi.stubGlobal("navigator", { hardwareConcurrency: 8 });
    vi.stubGlobal("matchMedia", (q: string) => ({
      matches: false,
      media: q,
      addEventListener: () => undefined,
      removeEventListener: () => undefined,
    }));
    vi.stubGlobal("innerWidth", 1440);
    const got: Capability = detectCapability({ hasWebGL: true });
    expect(got).toBe("canvas");
  });

  it("falls back to mp4 on low-core devices", () => {
    vi.stubGlobal("navigator", { hardwareConcurrency: 2 });
    vi.stubGlobal("matchMedia", (q: string) => ({
      matches: false,
      media: q,
      addEventListener: () => undefined,
      removeEventListener: () => undefined,
    }));
    vi.stubGlobal("innerWidth", 1440);
    expect(detectCapability({ hasWebGL: true })).toBe("mp4");
  });

  it("falls back to mp4 on narrow viewports", () => {
    vi.stubGlobal("navigator", { hardwareConcurrency: 8 });
    vi.stubGlobal("matchMedia", (q: string) => ({
      matches: false,
      media: q,
      addEventListener: () => undefined,
      removeEventListener: () => undefined,
    }));
    vi.stubGlobal("innerWidth", 600);
    expect(detectCapability({ hasWebGL: true })).toBe("mp4");
  });

  it("falls back to mp4 when prefers-reduced-motion is set", () => {
    vi.stubGlobal("navigator", { hardwareConcurrency: 8 });
    vi.stubGlobal("matchMedia", (q: string) => ({
      matches: q.includes("reduce"),
      media: q,
      addEventListener: () => undefined,
      removeEventListener: () => undefined,
    }));
    vi.stubGlobal("innerWidth", 1440);
    expect(detectCapability({ hasWebGL: true })).toBe("mp4");
  });

  it("falls back to static when WebGL is missing", () => {
    vi.stubGlobal("navigator", { hardwareConcurrency: 8 });
    vi.stubGlobal("matchMedia", (q: string) => ({
      matches: false,
      media: q,
      addEventListener: () => undefined,
      removeEventListener: () => undefined,
    }));
    vi.stubGlobal("innerWidth", 1440);
    expect(detectCapability({ hasWebGL: false })).toBe("static");
  });
});
