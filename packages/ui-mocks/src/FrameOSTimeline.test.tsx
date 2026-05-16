import { describe, it, expect } from "vitest";
import { render } from "@testing-library/react";
import { FrameOSTimeline } from "./FrameOSTimeline";

describe("<FrameOSTimeline>", () => {
  it("renders a strip per clip", () => {
    const { container } = render(
      <FrameOSTimeline
        clips={[
          { id: "a", startMs: 0, durationMs: 1000, thumbnailHue: 10 },
          { id: "b", startMs: 1000, durationMs: 2000, thumbnailHue: 200 },
        ]}
        playheadMs={0}
        viewportMs={5000}
      />,
    );
    expect(container.querySelectorAll("[data-clip]").length).toBe(2);
  });

  it("positions playhead proportionally to viewportMs", () => {
    const { container } = render(
      <FrameOSTimeline clips={[]} playheadMs={2500} viewportMs={5000} />,
    );
    const ph = container.querySelector("[data-playhead]") as HTMLElement;
    expect(ph.style.left).toBe("50%");
  });
});
