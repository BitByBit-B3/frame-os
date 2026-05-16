import { loadFont as loadGeist } from "@remotion/google-fonts/Geist";
import { loadFont as loadGeistMono } from "@remotion/google-fonts/GeistMono";

export const loadBrandFonts = () => {
  const display = loadGeist("normal", {
    weights: ["400", "500", "600"],
    subsets: ["latin"],
  });
  const mono = loadGeistMono("normal", {
    weights: ["400", "500"],
    subsets: ["latin"],
  });
  return { display, mono };
};
