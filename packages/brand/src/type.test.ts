import { describe, it, expect } from "vitest";
import { TYPE } from "./type";

describe("TYPE tokens", () => {
  it("uses Geist Sans for display", () => {
    expect(TYPE.display.family).toBe("Geist");
  });

  it("uses Geist Mono for code/chat", () => {
    expect(TYPE.mono.family).toBe("Geist Mono");
  });

  it("tight tracking on headlines", () => {
    expect(TYPE.display.tracking).toBe("-0.02em");
  });

  it("line-height 1.1 on headlines", () => {
    expect(TYPE.display.lineHeight).toBe(1.1);
  });

  it("exposes weight scale", () => {
    expect(TYPE.display.weights).toEqual({
      regular: 400,
      medium: 500,
      semibold: 600,
    });
  });
});
