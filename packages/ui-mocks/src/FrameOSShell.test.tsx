import { describe, it, expect } from "vitest";
import { render } from "@testing-library/react";
import { FrameOSShell } from "./FrameOSShell";

describe("<FrameOSShell>", () => {
  it("renders left, preview, and timeline slots", () => {
    const { getByText } = render(
      <FrameOSShell
        left={<div>LEFT</div>}
        preview={<div>PREVIEW</div>}
        timeline={<div>TIMELINE</div>}
      />,
    );
    expect(getByText("LEFT")).toBeTruthy();
    expect(getByText("PREVIEW")).toBeTruthy();
    expect(getByText("TIMELINE")).toBeTruthy();
  });
});
