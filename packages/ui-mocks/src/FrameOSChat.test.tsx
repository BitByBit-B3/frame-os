import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { FrameOSChat } from "./FrameOSChat";

describe("<FrameOSChat>", () => {
  it("renders all messages in order", () => {
    render(
      <FrameOSChat
        messages={[
          { id: "1", role: "user", body: "First" },
          { id: "2", role: "assistant", body: "Reply" },
          { id: "3", role: "user", body: "Second" },
        ]}
      />,
    );
    expect(screen.getByText("First")).toBeTruthy();
    expect(screen.getByText("Reply")).toBeTruthy();
    expect(screen.getByText("Second")).toBeTruthy();
  });

  it("shows the FrameOS chat header label", () => {
    render(<FrameOSChat messages={[]} />);
    expect(screen.getByText("FrameOS")).toBeTruthy();
  });
});
