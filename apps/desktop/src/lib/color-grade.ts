import type { ClipColor, LutName } from "@/types/timeline";
import { DEFAULT_CLIP_COLOR } from "@/types/timeline";

export const LUT_FILTERS: Record<LutName, string> = {
  neutral: "",
  "teal-orange": "saturate(1.15) hue-rotate(-8deg) contrast(1.08)",
  mono: "grayscale(1) contrast(1.1)",
  warm: "saturate(1.1) sepia(0.18) brightness(1.04)",
  cool: "saturate(0.95) hue-rotate(8deg) brightness(0.97)",
  "high-contrast": "contrast(1.3) saturate(1.05)",
};

export function lutFilter(lut: LutName | undefined): string {
  if (!lut) return "";
  return LUT_FILTERS[lut] ?? "";
}

export function colorToCssFilter(color: ClipColor | undefined | null): string {
  if (!color) return "";
  const c: ClipColor = { ...DEFAULT_CLIP_COLOR, ...color };

  const parts: string[] = [];

  const lutStr = lutFilter(c.lut);
  if (lutStr) parts.push(lutStr);

  const gainBoost = (c.gain - 1) * 0.5;
  const liftBoost = (c.lift - 1) * 0.2;
  const exposureBoost = c.exposure / 200;
  const brightness = Math.max(0.1, 1 + exposureBoost + gainBoost + liftBoost);
  if (brightness !== 1) parts.push(`brightness(${brightness.toFixed(3)})`);

  const gammaBoost = (c.gamma - 1) * 0.4;
  const contrastBoost = c.contrast / 200;
  const highlightsBoost = c.highlights / 400;
  const shadowsBoost = -c.shadows / 400;
  const contrast = Math.max(
    0.1,
    1 + contrastBoost + gammaBoost + highlightsBoost + shadowsBoost,
  );
  if (contrast !== 1) parts.push(`contrast(${contrast.toFixed(3)})`);

  const balanceSatBoost =
    (Math.hypot(c.liftBalance.x, c.liftBalance.y) +
      Math.hypot(c.gammaBalance.x, c.gammaBalance.y) +
      Math.hypot(c.gainBalance.x, c.gainBalance.y)) *
    0.15;
  const satBoost = c.saturation / 100;
  const vibBoost = c.vibrance / 200;
  const saturate = Math.max(0, 1 + satBoost + vibBoost + balanceSatBoost);
  if (saturate !== 1) parts.push(`saturate(${saturate.toFixed(3)})`);

  const balanceHue =
    (c.liftBalance.x + c.gammaBalance.x + c.gainBalance.x) * 30 +
    (c.liftBalance.y + c.gammaBalance.y + c.gainBalance.y) * -20;
  const hue = c.temp / 50 + c.tint / 4 + balanceHue;
  if (hue !== 0) parts.push(`hue-rotate(${hue.toFixed(2)}deg)`);

  if (c.temp > 0) {
    const sepia = Math.min(0.6, c.temp / 1000);
    if (sepia > 0.01) parts.push(`sepia(${sepia.toFixed(3)})`);
  }

  return parts.join(" ");
}

export function lutThumbFilter(lut: LutName): string {
  return lutFilter(lut) || "none";
}
