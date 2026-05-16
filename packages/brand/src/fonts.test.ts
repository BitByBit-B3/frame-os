import { describe, it, expect, vi } from "vitest";

vi.mock("@remotion/google-fonts/Geist", () => ({
  loadFont: vi.fn(() => ({ fontFamily: "Geist" })),
}));
vi.mock("@remotion/google-fonts/GeistMono", () => ({
  loadFont: vi.fn(() => ({ fontFamily: "Geist Mono" })),
}));

import { loadBrandFonts } from "./fonts";

describe("loadBrandFonts", () => {
  it("returns both display + mono font families", () => {
    const result = loadBrandFonts();
    expect(result.display.fontFamily).toBe("Geist");
    expect(result.mono.fontFamily).toBe("Geist Mono");
  });
});
