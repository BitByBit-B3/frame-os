import { describe, it, expect } from "vitest";
import { ENTRANCE, EXIT, SPRING_ARRIVE } from "./easings";

describe("easings", () => {
  it("ENTRANCE is an expo-out bezier", () => {
    expect(ENTRANCE).toEqual([0.16, 1, 0.3, 1]);
  });

  it("EXIT is an expo-in bezier", () => {
    expect(EXIT).toEqual([0.7, 0, 0.84, 0]);
  });

  it("SPRING_ARRIVE is highly-damped, low-mass", () => {
    expect(SPRING_ARRIVE).toEqual({
      damping: 200,
      mass: 0.5,
      stiffness: 100,
    });
  });
});
