export type Capability = "canvas" | "mp4" | "static";

interface DetectInput {
  hasWebGL: boolean;
}

const MIN_CORES = 4;
const MIN_WIDTH = 768;

export const detectCapability = ({ hasWebGL }: DetectInput): Capability => {
  if (!hasWebGL) return "static";
  const cores = typeof navigator !== "undefined" ? navigator.hardwareConcurrency ?? 0 : 0;
  if (cores < MIN_CORES) return "mp4";
  const width = typeof window !== "undefined" ? window.innerWidth : 0;
  if (width < MIN_WIDTH) return "mp4";
  const reduce =
    typeof window !== "undefined" && typeof window.matchMedia === "function"
      ? window.matchMedia("(prefers-reduced-motion: reduce)").matches
      : false;
  if (reduce) return "mp4";
  return "canvas";
};

export const probeWebGL = (): boolean => {
  if (typeof document === "undefined") return false;
  try {
    const canvas = document.createElement("canvas");
    const gl = canvas.getContext("webgl2") || canvas.getContext("webgl");
    return gl !== null;
  } catch {
    return false;
  }
};
