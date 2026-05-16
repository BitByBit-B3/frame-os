import { describe, it, expect } from "vitest";
import { SFX, SFX_FILENAMES } from "./manifest";

describe("SFX manifest", () => {
  it("registers all 9 sound effects required by the storyboard", () => {
    const keys = Object.keys(SFX).sort();
    expect(keys).toEqual([
      "click",
      "lockIn",
      "pluck",
      "scoreBed",
      "subHit",
      "tick",
      "type",
      "voTagline",
      "whoosh",
    ]);
  });

  it("each entry resolves to /sfx/<filename>.mp3 via staticFile path", () => {
    expect(SFX.whoosh).toBe("/sfx/whoosh.mp3");
    expect(SFX.scoreBed).toBe("/sfx/score-bed.mp3");
    expect(SFX.voTagline).toBe("/sfx/vo-tagline.mp3");
  });

  it("exposes filenames as a flat array (used by copy_to_bin rule)", () => {
    expect(SFX_FILENAMES.length).toBe(9);
    expect(SFX_FILENAMES).toContain("score-bed.mp3");
  });
});
