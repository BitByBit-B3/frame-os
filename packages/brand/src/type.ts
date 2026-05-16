export const TYPE = Object.freeze({
  display: {
    family: "Geist",
    tracking: "-0.02em",
    lineHeight: 1.1,
    weights: { regular: 400, medium: 500, semibold: 600 },
  },
  mono: {
    family: "Geist Mono",
    tracking: "0",
    lineHeight: 1.4,
    weights: { regular: 400, medium: 500 },
  },
} as const);

export type DisplayWeight = keyof typeof TYPE.display.weights;
export type MonoWeight = keyof typeof TYPE.mono.weights;
