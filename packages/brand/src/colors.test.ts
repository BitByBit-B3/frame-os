import { describe, it, expect } from "vitest";
import { COLORS } from "./colors";

describe("COLORS", () => {
  it("uses #07070a as bg (not pure black — would kill glow)", () => {
    expect(COLORS.bg).toBe("#07070a");
  });

  it("uses violet #8b5cf6 as accent", () => {
    expect(COLORS.accent).toBe("#8b5cf6");
  });

  it("defines an accent-glow with alpha", () => {
    expect(COLORS.accentGlow).toBe("rgba(139, 92, 246, 0.4)");
  });

  it("defines fg, muted", () => {
    expect(COLORS.fg).toBe("#f5f5f7");
    expect(COLORS.muted).toBe("#6b7280");
  });

  it("is frozen (no accidental mutation)", () => {
    expect(Object.isFrozen(COLORS)).toBe(true);
  });
});
