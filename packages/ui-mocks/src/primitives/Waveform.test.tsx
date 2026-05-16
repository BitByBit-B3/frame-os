import { describe, it, expect } from "vitest";
import { render } from "@testing-library/react";
import { Waveform } from "./Waveform";

describe("<Waveform>", () => {
  it("renders requested bar count", () => {
    const { container } = render(<Waveform bars={32} progress={1} />);
    expect(container.querySelectorAll("[data-bar]").length).toBe(32);
  });

  it("hides bars beyond progress fraction", () => {
    const { container } = render(<Waveform bars={10} progress={0.5} />);
    const visible = Array.from(
      container.querySelectorAll("[data-bar]"),
    ).filter((b) => (b as HTMLElement).style.opacity !== "0");
    expect(visible.length).toBeLessThanOrEqual(5);
  });
});
