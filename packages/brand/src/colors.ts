export const COLORS = Object.freeze({
  bg: "#07070a",
  fg: "#f5f5f7",
  accent: "#8b5cf6",
  accentGlow: "rgba(139, 92, 246, 0.4)",
  muted: "#6b7280",
} as const);

export type ColorToken = keyof typeof COLORS;
