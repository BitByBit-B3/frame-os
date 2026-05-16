import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { FrameOSCaptions } from "./FrameOSCaptions";

describe("<FrameOSCaptions>", () => {
  it("renders each caption", () => {
    render(
      <FrameOSCaptions
        captions={[
          { id: "1", startMs: 0, durationMs: 500, text: "Hello" },
          { id: "2", startMs: 500, durationMs: 500, text: "World" },
        ]}
        viewportMs={2000}
      />,
    );
    expect(screen.getByText("Hello")).toBeTruthy();
    expect(screen.getByText("World")).toBeTruthy();
  });

  it("flags highlighted captions visually", () => {
    const { container } = render(
      <FrameOSCaptions
        captions={[
          { id: "1", startMs: 0, durationMs: 500, text: "X", highlighted: true },
        ]}
        viewportMs={1000}
      />,
    );
    const c = container.querySelector("[data-highlighted='true']");
    expect(c).toBeTruthy();
  });
});
