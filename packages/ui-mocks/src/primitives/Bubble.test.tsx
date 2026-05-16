import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { Bubble } from "./Bubble";

describe("<Bubble>", () => {
  it("renders user bubble with body text", () => {
    render(<Bubble role="user" body="Hello there" />);
    expect(screen.getByText("Hello there")).toBeTruthy();
  });

  it("applies user-role accent border", () => {
    const { container } = render(<Bubble role="user" body="x" />);
    const el = container.firstChild as HTMLElement;
    expect(el.dataset.role).toBe("user");
  });

  it("applies assistant-role neutral border", () => {
    const { container } = render(<Bubble role="assistant" body="x" />);
    const el = container.firstChild as HTMLElement;
    expect(el.dataset.role).toBe("assistant");
  });
});
