import { existsSync, mkdirSync, copyFileSync, statSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, "..");
const source = resolve(root, "../marketing-video/out/hero-cinematic.mp4");
const dest = resolve(root, "public/hero-cinematic.mp4");

mkdirSync(dirname(dest), { recursive: true });

if (existsSync(source)) {
  copyFileSync(source, dest);
  const size = statSync(dest).size;
  process.stdout.write(`[copy-hero] copied ${size} bytes to public/hero-cinematic.mp4\n`);
} else {
  process.stdout.write(
    "[copy-hero] source mp4 not found at apps/marketing-video/out/hero-cinematic.mp4; site will use the static fallback only\n",
  );
}
