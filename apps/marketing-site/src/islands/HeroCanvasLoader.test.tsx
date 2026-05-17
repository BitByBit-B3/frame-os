import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, cleanup } from "@testing-library/react";

vi.mock("./HeroCanvas", () => ({
  HeroCanvas: () => <div data-testid="canvas-mock" />,
}));

let capabilityResult: "canvas" | "mp4" | "static" = "canvas";

vi.mock("@/lib/capability", () => ({
  detectCapability: () => capabilityResult,
  probeWebGL: () => true,
}));

import { HeroCanvasLoader } from "./HeroCanvasLoader";

describe("HeroCanvasLoader", () => {
  beforeEach(() => {
    capabilityResult = "canvas";
  });

  afterEach(() => {
    cleanup();
  });

  it("mounts the canvas mock when capability is canvas", async () => {
    capabilityResult = "canvas";
    const { findByTestId } = render(<HeroCanvasLoader mp4Src="/hero.mp4" />);
    expect(await findByTestId("canvas-mock")).toBeTruthy();
  });

  it("mounts the mp4 when capability is mp4", () => {
    capabilityResult = "mp4";
    const { container } = render(<HeroCanvasLoader mp4Src="/hero.mp4" />);
    const video = container.querySelector("video");
    expect(video).toBeTruthy();
    expect(video?.getAttribute("src")).toBe("/hero.mp4");
  });

  it("renders nothing extra when capability is static", () => {
    capabilityResult = "static";
    const { container } = render(<HeroCanvasLoader mp4Src="/hero.mp4" />);
    expect(container.querySelector("video")).toBeNull();
    expect(container.querySelector("[data-testid='canvas-mock']")).toBeNull();
  });
});
