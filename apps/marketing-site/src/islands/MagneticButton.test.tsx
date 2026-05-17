import { describe, it, expect, afterEach } from "vitest";
import { render, fireEvent, cleanup } from "@testing-library/react";
import { MagneticButton } from "./MagneticButton";

describe("MagneticButton", () => {
  afterEach(() => {
    cleanup();
  });

  it("renders children and an href", () => {
    const { getByRole, getByText } = render(
      <MagneticButton href="/get">click me</MagneticButton>,
    );
    expect(getByText("click me")).toBeTruthy();
    expect(getByRole("link").getAttribute("href")).toBe("/get");
  });

  it("translates on mousemove and resets on mouseleave", () => {
    const { getByRole } = render(
      <MagneticButton href="#" strength={0.5}>x</MagneticButton>,
    );
    const link = getByRole("link") as HTMLElement;
    Object.defineProperty(link, "getBoundingClientRect", {
      value: () => ({ left: 0, top: 0, width: 100, height: 100, right: 100, bottom: 100, x: 0, y: 0, toJSON: () => ({}) }),
      configurable: true,
    });
    fireEvent.mouseMove(link, { clientX: 100, clientY: 50 });
    expect(link.style.transform).toContain("translate(25px, 0px)");
    fireEvent.mouseLeave(link);
    expect(link.style.transform).toBe("translate(0, 0)");
  });
});
