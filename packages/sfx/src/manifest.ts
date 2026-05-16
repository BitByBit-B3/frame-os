const SFX_MAP = {
  whoosh: "whoosh.mp3",
  click: "click.mp3",
  tick: "tick.mp3",
  subHit: "sub-hit.mp3",
  pluck: "pluck.mp3",
  lockIn: "lock-in.mp3",
  type: "type.mp3",
  scoreBed: "score-bed.mp3",
  voTagline: "vo-tagline.mp3",
} as const;

export const SFX = Object.freeze(
  Object.fromEntries(
    Object.entries(SFX_MAP).map(([k, v]) => [k, `/sfx/${v}`]),
  ),
) as { readonly [K in keyof typeof SFX_MAP]: string };

export const SFX_FILENAMES = Object.values(SFX_MAP);

export type SfxKey = keyof typeof SFX_MAP;
