import { describe, it, expect, vi, afterEach } from "vitest";
import { render, waitFor, cleanup } from "@testing-library/react";
import { Counter } from "./Counter";

class StubIO implements IntersectionObserver {
  callback: IntersectionObserverCallback;
  root = null;
  rootMargin = "";
  thresholds: number[] = [];
  constructor(cb: IntersectionObserverCallback) {
    this.callback = cb;
  }
  disconnect() {}
  observe(target: Element) {
    setTimeout(() => {
      this.callback(
        [
          {
            isIntersecting: true,
            target,
            intersectionRatio: 1,
            boundingClientRect: target.getBoundingClientRect(),
            intersectionRect: target.getBoundingClientRect(),
            rootBounds: null,
            time: 0,
          } as IntersectionObserverEntry,
        ],
        this as unknown as IntersectionObserver,
      );
    }, 0);
  }
  takeRecords(): IntersectionObserverEntry[] {
    return [];
  }
  unobserve() {}
}

describe("Counter", () => {
  afterEach(() => {
    cleanup();
  });

  it("counts up to its target after entering view", async () => {
    vi.stubGlobal("IntersectionObserver", StubIO);
    const { getByText } = render(<Counter to={47} suffix="" durationMs={50} />);
    await waitFor(() => expect(getByText("47")).toBeTruthy(), { timeout: 600 });
  });

  it("renders the suffix", async () => {
    vi.stubGlobal("IntersectionObserver", StubIO);
    const { findByText } = render(<Counter to={6} suffix=" hrs" durationMs={30} />);
    expect(await findByText("6 hrs")).toBeTruthy();
  });
});
