import { describe, it, expect } from "vitest";
import {
  counterTick,
  hScrollProgress,
  magneticDelta,
  tiltAngles,
} from "./use-scroll";

describe("counterTick", () => {
  it("starts at 0", () => {
    expect(counterTick({ now: 0, start: 0, durationMs: 1000, to: 100 })).toBe(0);
  });

  it("eases to the target at the end", () => {
    expect(
      counterTick({ now: 1000, start: 0, durationMs: 1000, to: 100 }),
    ).toBe(100);
  });

  it("clamps past the end", () => {
    expect(
      counterTick({ now: 5000, start: 0, durationMs: 1000, to: 100 }),
    ).toBe(100);
  });

  it("is monotonically increasing", () => {
    const a = counterTick({ now: 200, start: 0, durationMs: 1000, to: 100 });
    const b = counterTick({ now: 600, start: 0, durationMs: 1000, to: 100 });
    expect(b).toBeGreaterThan(a);
  });
});

describe("magneticDelta", () => {
  it("returns zero at the element center", () => {
    const d = magneticDelta({
      cursorX: 100,
      cursorY: 50,
      rect: { left: 50, top: 0, width: 100, height: 100 },
      strength: 0.5,
    });
    expect(d).toEqual({ dx: 0, dy: 0 });
  });

  it("scales by strength", () => {
    const d = magneticDelta({
      cursorX: 200,
      cursorY: 50,
      rect: { left: 50, top: 0, width: 100, height: 100 },
      strength: 0.5,
    });
    expect(d.dx).toBe(50);
    expect(d.dy).toBe(0);
  });
});

describe("tiltAngles", () => {
  it("returns no tilt at the center", () => {
    const t = tiltAngles({
      cursorX: 50,
      cursorY: 50,
      rect: { left: 0, top: 0, width: 100, height: 100 },
      max: 8,
    });
    expect(t).toEqual({ rotateX: 0, rotateY: 0 });
  });

  it("rotates Y right when cursor is right of center", () => {
    const t = tiltAngles({
      cursorX: 100,
      cursorY: 50,
      rect: { left: 0, top: 0, width: 100, height: 100 },
      max: 8,
    });
    expect(t.rotateY).toBe(4);
    expect(t.rotateX).toBe(0);
  });

  it("rotates X negative when cursor is below center", () => {
    const t = tiltAngles({
      cursorX: 50,
      cursorY: 100,
      rect: { left: 0, top: 0, width: 100, height: 100 },
      max: 8,
    });
    expect(t.rotateX).toBe(-4);
  });
});

describe("hScrollProgress", () => {
  it("returns 0 before the section enters the sticky range", () => {
    expect(
      hScrollProgress({
        containerTop: 200,
        containerHeight: 3000,
        viewportHeight: 1000,
      }),
    ).toBe(0);
  });

  it("returns 0.5 at the midpoint of the sticky range", () => {
    expect(
      hScrollProgress({
        containerTop: -1000,
        containerHeight: 3000,
        viewportHeight: 1000,
      }),
    ).toBe(0.5);
  });

  it("clamps to 1 past the end", () => {
    expect(
      hScrollProgress({
        containerTop: -5000,
        containerHeight: 3000,
        viewportHeight: 1000,
      }),
    ).toBe(1);
  });

  it("returns 0 when container shorter than viewport", () => {
    expect(
      hScrollProgress({
        containerTop: 0,
        containerHeight: 500,
        viewportHeight: 1000,
      }),
    ).toBe(0);
  });
});
