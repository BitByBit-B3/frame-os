export type ClipPaletteEntry = readonly [string, string, string, string];

export const CLIP_PALETTE: readonly ClipPaletteEntry[] = [
  ["#1a2a3a", "#2d4258", "#5a7390", "#c4a572"],
  ["#2a1f2e", "#4a3a52", "#7a6a7e", "#d4a584"],
  ["#1e2620", "#2e3a30", "#586250", "#a8b890"],
  ["#2a1a14", "#4a322a", "#7a5448", "#d09078"],
  ["#1c1e2a", "#2c2e44", "#525468", "#8a9cc0"],
  ["#1a1a1a", "#2e2e2e", "#5a5a5a", "#bfbfbf"],
  ["#2a1e1e", "#4a3636", "#806060", "#c89090"],
  ["#1e2422", "#2e3a36", "#56685e", "#9ab0a4"],
  ["#252028", "#3e3848", "#665870", "#a89ab8"],
  ["#2a2418", "#403624", "#6a5a3a", "#b89e6e"],
  ["#16242a", "#244048", "#487078", "#88b8c0"],
  ["#28201a", "#48382a", "#785840", "#c8a880"],
] as const;

export function clipPaletteAt(index: number): ClipPaletteEntry {
  return CLIP_PALETTE[Math.abs(index) % CLIP_PALETTE.length] as ClipPaletteEntry;
}
