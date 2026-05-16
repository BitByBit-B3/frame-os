import { describe, it, expect } from "vitest";
import { render } from "@testing-library/react";
import { FrameOSPreview } from "./FrameOSPreview";

describe("<FrameOSPreview>", () => {
  it("renders a frame container", () => {
    const { container } = render(<FrameOSPreview label="Talking head" />);
    const frame = container.querySelector("[data-preview-frame]");
    expect(frame).toBeTruthy();
  });

  it("displays a label overlay when provided", () => {
    const { getByText } = render(<FrameOSPreview label="B-roll: mountains" />);
    expect(getByText("B-roll: mountains")).toBeTruthy();
  });
});
