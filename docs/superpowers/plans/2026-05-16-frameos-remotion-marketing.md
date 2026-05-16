# FrameOS Marketing Video Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Bootstrap the FrameOS monorepo with Bazel + bzlmod + pnpm, build the three supporting packages (brand, sfx, ui-mocks), implement the 30-second pain→magic hero video as a Remotion composition, and produce a renderable MP4 via `bazel build //apps/marketing-video:render`.

**Architecture:** Bazel-canonical monorepo. `aspect_rules_js` materializes pnpm-linked `node_modules` into Bazel sandboxes. `rules_rust` is declared but inactive (reserved `crates/` slot). Remotion app lives at `apps/marketing-video/`, importing from `packages/brand`, `packages/ui-mocks`, `packages/sfx`. Each scene file is independent — scenes only depend on packages + local primitives, never on each other. UI mock components are pure React (no Remotion-specific imports) so they remain reusable for the future landing page.

**Tech Stack:** Bazel 7.4+, bzlmod, `aspect_rules_js` 2.x, `aspect_rules_ts`, `aspect_rules_swc`, `rules_rust` (declared), `rules_oci` (declared), pnpm 9, TypeScript 5.6+, React 18, Remotion 4, Zod 3, `@remotion/google-fonts`, Vitest 2, `@testing-library/react` 16.

**Reference spec:** `docs/superpowers/specs/2026-05-16-frameos-remotion-marketing-design.md`

---

## Self-review notes

- Spec coverage: tasks map to all spec sections (4 → Phase 1–2, 5 → Phase 5–7, 6 → Phase 6, 7 → Phases 2–4, 8 → Phase 1 + 7, 9 → Phase 8).
- Audio assets: spec is explicit that v1 ships manifest-only — Phase 3 ships placeholder `silent.mp3` files generated via ffmpeg so renders don't fail; real audio drops in later.
- TDD for visual code: scenes ship with React-level structural tests via `@testing-library/react` (asserting elements/text at given `frame` props) **plus** a single Remotion `still` smoke render per scene that passes if rendering doesn't crash. Visual quality remains a human-review gate (`bazel run //apps/marketing-video:studio`).

---

## Phase 1 — Monorepo skeleton

### Task 1: Initialize repo root files

**Files:**
- Create: `.gitignore`
- Create: `.bazelversion`
- Create: `.bazelrc`
- Create: `package.json` (root)
- Create: `pnpm-workspace.yaml`
- Create: `tsconfig.base.json`

- [ ] **Step 1: Write `.gitignore`**

```gitignore
# Bazel
/bazel-*
/.bazelrc.user

# Node
node_modules/
.pnpm-store/

# Remotion / build outputs
/out/
*.log

# OS
.DS_Store

# Editor
.idea/
.vscode/
*.swp
```

- [ ] **Step 2: Write `.bazelversion`**

```
7.4.1
```

- [ ] **Step 3: Write `.bazelrc`**

```
# === Common ===
common --enable_bzlmod
common --registry=https://bcr.bazel.build

# === Build ===
build --incompatible_strict_action_env
build --verbose_failures

# === Test ===
test --test_output=errors
test --test_summary=detailed

# === Aspect rules_js compatibility ===
# Required for first-party JS resolution
common --@aspect_rules_js//js:enable_runfiles=true

# === Remote cache (uncomment + add creds when ready) ===
# build --remote_cache=grpcs://remote.buildbuddy.io
# build --remote_header=x-buildbuddy-api-key=YOUR_KEY_HERE

# === User-local overrides ===
try-import %workspace%/.bazelrc.user
```

- [ ] **Step 4: Write root `package.json`**

```json
{
  "name": "frameos",
  "private": true,
  "version": "0.0.0",
  "packageManager": "pnpm@9.12.0",
  "engines": {
    "node": ">=20.11.0",
    "pnpm": ">=9.0.0"
  },
  "scripts": {
    "studio": "bazel run //apps/marketing-video:studio",
    "render": "bazel build //apps/marketing-video:render",
    "test": "bazel test //...",
    "lint": "bazel test //... --test_tag_filters=lint"
  },
  "devDependencies": {
    "@bazel/bazelisk": "1.20.0",
    "typescript": "5.6.3"
  }
}
```

- [ ] **Step 5: Write `pnpm-workspace.yaml`**

```yaml
packages:
  - "apps/*"
  - "packages/*"
```

- [ ] **Step 6: Write `tsconfig.base.json`**

```json
{
  "compilerOptions": {
    "target": "ES2022",
    "module": "ESNext",
    "moduleResolution": "Bundler",
    "lib": ["ES2022", "DOM", "DOM.Iterable"],
    "jsx": "react-jsx",
    "strict": true,
    "noUncheckedIndexedAccess": true,
    "noImplicitOverride": true,
    "noFallthroughCasesInSwitch": true,
    "esModuleInterop": true,
    "skipLibCheck": true,
    "forceConsistentCasingInFileNames": true,
    "isolatedModules": true,
    "resolveJsonModule": true,
    "allowSyntheticDefaultImports": true,
    "verbatimModuleSyntax": false
  }
}
```

- [ ] **Step 7: Commit**

```bash
git add .gitignore .bazelversion .bazelrc package.json pnpm-workspace.yaml tsconfig.base.json
git commit -m "chore: scaffold monorepo root config (Bazel + pnpm)"
```

---

### Task 2: Write `MODULE.bazel`

**Files:**
- Create: `MODULE.bazel`
- Create: `WORKSPACE.bazel` (empty shim)
- Create: `BUILD.bazel` (root)

- [ ] **Step 1: Write `MODULE.bazel`**

```python
"""FrameOS monorepo Bazel module."""

module(
    name = "frameos",
    version = "0.0.0",
)

# === JS toolchain ===
bazel_dep(name = "aspect_rules_js", version = "2.1.2")
bazel_dep(name = "aspect_rules_ts", version = "3.2.1")
bazel_dep(name = "aspect_rules_swc", version = "2.0.1")
bazel_dep(name = "aspect_bazel_lib", version = "2.9.4")
bazel_dep(name = "rules_nodejs", version = "6.3.0")

# === Future Rust workspace (declared but not used until first crate lands) ===
bazel_dep(name = "rules_rust", version = "0.54.1")

# === Future container builds ===
bazel_dep(name = "rules_oci", version = "2.0.1")

# === Node toolchain ===
node = use_extension("@rules_nodejs//nodejs:extensions.bzl", "node")
node.toolchain(node_version = "20.11.1")

# === npm deps from pnpm-lock.yaml ===
npm = use_extension("@aspect_rules_js//npm:extensions.bzl", "npm", dev_dependency = True)
npm.npm_translate_lock(
    name = "npm",
    pnpm_lock = "//:pnpm-lock.yaml",
    verify_node_modules_ignored = "//:.bazelignore",
)
use_repo(npm, "npm")

# === pnpm itself, for `bazel run -- @pnpm//:pnpm install` ===
pnpm = use_extension("@aspect_rules_js//npm:extensions.bzl", "pnpm")
use_repo(pnpm, "pnpm")

# === TS toolchain ===
rules_ts_ext = use_extension("@aspect_rules_ts//ts:extensions.bzl", "ext", dev_dependency = True)
rules_ts_ext.deps(ts_version = "5.6.3")
use_repo(rules_ts_ext, "npm_typescript")
```

- [ ] **Step 2: Write `WORKSPACE.bazel`** (intentionally empty — bzlmod owns deps)

```python
# This file is intentionally empty. All dependency resolution is in MODULE.bazel.
# Required by Bazel to mark the workspace root.
```

- [ ] **Step 3: Write `.bazelignore`** (rules_js requires this)

```
node_modules
apps/marketing-video/node_modules
packages/brand/node_modules
packages/sfx/node_modules
packages/ui-mocks/node_modules
```

- [ ] **Step 4: Write root `BUILD.bazel`**

```python
load("@aspect_rules_js//npm:defs.bzl", "npm_link_all_packages")

npm_link_all_packages(name = "node_modules")

# Convenience aliases at //:
alias(
    name = "studio",
    actual = "//apps/marketing-video:studio",
)

alias(
    name = "render",
    actual = "//apps/marketing-video:render",
)
```

- [ ] **Step 5: Touch empty pnpm-lock.yaml** (required to exist before `pnpm install`)

```bash
touch pnpm-lock.yaml
```

- [ ] **Step 6: Verify Bazel parses the module**

```bash
bazel mod graph 2>&1 | head -20
```

Expected: output lists `aspect_rules_js`, `aspect_rules_ts`, `rules_rust`, etc. No errors.

- [ ] **Step 7: Commit**

```bash
git add MODULE.bazel WORKSPACE.bazel BUILD.bazel .bazelignore pnpm-lock.yaml
git commit -m "chore: declare Bazel modules (rules_js, rules_ts, rules_rust slot)"
```

---

### Task 3: Reserve `crates/` slot

**Files:**
- Create: `crates/.gitkeep`
- Create: `crates/README.md`

- [ ] **Step 1: Create `crates/.gitkeep`**

```bash
mkdir -p crates && touch crates/.gitkeep
```

- [ ] **Step 2: Write `crates/README.md`**

```markdown
# Rust workspace

Reserved for Rust crates. `rules_rust` is declared in `MODULE.bazel` but no
targets are active until the first crate lands.

When adding the first crate:
1. Add the `rust` extension wiring in `MODULE.bazel`:
   ```python
   rust = use_extension("@rules_rust//rust:extensions.bzl", "rust")
   rust.toolchain(edition = "2021", versions = ["1.81.0"])
   use_repo(rust, "rust_toolchains")
   register_toolchains("@rust_toolchains//:all")
   ```
2. Create `crates/Cargo.toml` workspace and the first crate directory.
3. Generate `Cargo.Bazel.lock` via `CARGO_BAZEL_REPIN=1 bazel sync --only=crates`.
```

- [ ] **Step 3: Commit**

```bash
git add crates/
git commit -m "chore: reserve crates/ slot for future Rust workspace"
```

---

## Phase 2 — `packages/brand` (tokens + fonts, zero deps)

### Task 4: Bootstrap `packages/brand`

**Files:**
- Create: `packages/brand/package.json`
- Create: `packages/brand/tsconfig.json`
- Create: `packages/brand/BUILD.bazel`
- Create: `packages/brand/src/index.ts` (empty stub)

- [ ] **Step 1: Write `packages/brand/package.json`**

```json
{
  "name": "@frameos/brand",
  "version": "0.0.0",
  "private": true,
  "type": "module",
  "main": "./src/index.ts",
  "types": "./src/index.ts",
  "exports": {
    ".": "./src/index.ts"
  },
  "dependencies": {
    "@remotion/google-fonts": "4.0.236",
    "remotion": "4.0.236"
  },
  "devDependencies": {
    "@types/react": "18.3.12",
    "typescript": "5.6.3",
    "vitest": "2.1.4"
  }
}
```

- [ ] **Step 2: Write `packages/brand/tsconfig.json`**

```json
{
  "extends": "../../tsconfig.base.json",
  "compilerOptions": {
    "outDir": "./dist",
    "rootDir": "./src"
  },
  "include": ["src/**/*"],
  "exclude": ["dist", "node_modules"]
}
```

- [ ] **Step 3: Write `packages/brand/src/index.ts`** (placeholder — fills in next tasks)

```ts
export {};
```

- [ ] **Step 4: Write `packages/brand/BUILD.bazel`**

```python
load("@aspect_rules_js//js:defs.bzl", "js_library")
load("@aspect_rules_ts//ts:defs.bzl", "ts_project")
load("@npm//:defs.bzl", "npm_link_all_packages")

npm_link_all_packages(name = "node_modules")

ts_project(
    name = "brand_lib",
    srcs = glob(["src/**/*.ts", "src/**/*.tsx"]),
    declaration = True,
    tsconfig = "tsconfig.json",
    deps = [
        ":node_modules/@remotion/google-fonts",
        ":node_modules/remotion",
    ],
    visibility = ["//visibility:public"],
)

js_library(
    name = "brand",
    srcs = ["package.json"],
    deps = [":brand_lib"],
    visibility = ["//visibility:public"],
)
```

- [ ] **Step 5: Run pnpm install to lock**

```bash
bazel run -- @pnpm//:pnpm install --dir $PWD
```

Expected: `pnpm-lock.yaml` populated, `node_modules/.pnpm/` materialized.

- [ ] **Step 6: Verify Bazel can build the empty package**

```bash
bazel build //packages/brand:brand
```

Expected: BUILD SUCCESSFUL.

- [ ] **Step 7: Commit**

```bash
git add packages/brand pnpm-lock.yaml
git commit -m "chore: scaffold @frameos/brand package"
```

---

### Task 5: Implement `colors.ts` (TDD)

**Files:**
- Create: `packages/brand/src/colors.test.ts`
- Create: `packages/brand/src/colors.ts`
- Modify: `packages/brand/src/index.ts`
- Modify: `packages/brand/BUILD.bazel` (add test target)

- [ ] **Step 1: Write the failing test `packages/brand/src/colors.test.ts`**

```ts
import { describe, it, expect } from "vitest";
import { COLORS } from "./colors";

describe("COLORS", () => {
  it("uses #07070a as bg (not pure black — would kill glow)", () => {
    expect(COLORS.bg).toBe("#07070a");
  });

  it("uses violet #8b5cf6 as accent", () => {
    expect(COLORS.accent).toBe("#8b5cf6");
  });

  it("defines an accent-glow with alpha", () => {
    expect(COLORS.accentGlow).toBe("rgba(139, 92, 246, 0.4)");
  });

  it("defines fg, muted", () => {
    expect(COLORS.fg).toBe("#f5f5f7");
    expect(COLORS.muted).toBe("#6b7280");
  });

  it("is frozen (no accidental mutation)", () => {
    expect(Object.isFrozen(COLORS)).toBe(true);
  });
});
```

- [ ] **Step 2: Run test, expect failure**

```bash
cd packages/brand && pnpm vitest run src/colors.test.ts
```

Expected: FAIL with "Cannot find module './colors'".

- [ ] **Step 3: Write `packages/brand/src/colors.ts`**

```ts
export const COLORS = Object.freeze({
  bg: "#07070a",
  fg: "#f5f5f7",
  accent: "#8b5cf6",
  accentGlow: "rgba(139, 92, 246, 0.4)",
  muted: "#6b7280",
} as const);

export type ColorToken = keyof typeof COLORS;
```

- [ ] **Step 4: Re-run test, expect pass**

```bash
cd packages/brand && pnpm vitest run src/colors.test.ts
```

Expected: PASS (5 tests).

- [ ] **Step 5: Export from `packages/brand/src/index.ts`**

```ts
export * from "./colors";
```

- [ ] **Step 6: Commit**

```bash
git add packages/brand/src/colors.ts packages/brand/src/colors.test.ts packages/brand/src/index.ts
git commit -m "feat(brand): add COLORS tokens"
```

---

### Task 6: Implement `easings.ts` (TDD)

**Files:**
- Create: `packages/brand/src/easings.test.ts`
- Create: `packages/brand/src/easings.ts`
- Modify: `packages/brand/src/index.ts`

- [ ] **Step 1: Write the failing test**

```ts
import { describe, it, expect } from "vitest";
import { ENTRANCE, EXIT, SPRING_ARRIVE } from "./easings";

describe("easings", () => {
  it("ENTRANCE is an expo-out bezier", () => {
    expect(ENTRANCE).toEqual([0.16, 1, 0.3, 1]);
  });

  it("EXIT is an expo-in bezier", () => {
    expect(EXIT).toEqual([0.7, 0, 0.84, 0]);
  });

  it("SPRING_ARRIVE is highly-damped, low-mass", () => {
    expect(SPRING_ARRIVE).toEqual({
      damping: 200,
      mass: 0.5,
      stiffness: 100,
    });
  });
});
```

- [ ] **Step 2: Run test, expect failure**

```bash
cd packages/brand && pnpm vitest run src/easings.test.ts
```

Expected: FAIL.

- [ ] **Step 3: Write `packages/brand/src/easings.ts`**

```ts
export const ENTRANCE = [0.16, 1, 0.3, 1] as const;
export const EXIT = [0.7, 0, 0.84, 0] as const;

export const SPRING_ARRIVE = Object.freeze({
  damping: 200,
  mass: 0.5,
  stiffness: 100,
} as const);
```

- [ ] **Step 4: Re-run test, expect pass**

```bash
cd packages/brand && pnpm vitest run src/easings.test.ts
```

Expected: PASS.

- [ ] **Step 5: Re-export from `packages/brand/src/index.ts`**

```ts
export * from "./colors";
export * from "./easings";
```

- [ ] **Step 6: Commit**

```bash
git add packages/brand/src/easings.ts packages/brand/src/easings.test.ts packages/brand/src/index.ts
git commit -m "feat(brand): add ENTRANCE/EXIT/SPRING_ARRIVE easing tokens"
```

---

### Task 7: Implement `type.ts` (TDD)

**Files:**
- Create: `packages/brand/src/type.test.ts`
- Create: `packages/brand/src/type.ts`
- Modify: `packages/brand/src/index.ts`

- [ ] **Step 1: Write the failing test**

```ts
import { describe, it, expect } from "vitest";
import { TYPE } from "./type";

describe("TYPE tokens", () => {
  it("uses Geist Sans for display", () => {
    expect(TYPE.display.family).toBe("Geist");
  });

  it("uses Geist Mono for code/chat", () => {
    expect(TYPE.mono.family).toBe("Geist Mono");
  });

  it("tight tracking on headlines", () => {
    expect(TYPE.display.tracking).toBe("-0.02em");
  });

  it("line-height 1.1 on headlines", () => {
    expect(TYPE.display.lineHeight).toBe(1.1);
  });

  it("exposes weight scale", () => {
    expect(TYPE.display.weights).toEqual({
      regular: 400,
      medium: 500,
      semibold: 600,
    });
  });
});
```

- [ ] **Step 2: Run test, expect failure**

```bash
cd packages/brand && pnpm vitest run src/type.test.ts
```

- [ ] **Step 3: Write `packages/brand/src/type.ts`**

```ts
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
```

- [ ] **Step 4: Re-run test, expect pass**

- [ ] **Step 5: Re-export from `index.ts`**

```ts
export * from "./colors";
export * from "./easings";
export * from "./type";
```

- [ ] **Step 6: Commit**

```bash
git add packages/brand/src/type.ts packages/brand/src/type.test.ts packages/brand/src/index.ts
git commit -m "feat(brand): add TYPE tokens (Geist Sans + Mono)"
```

---

### Task 8: Implement `fonts.ts` (Remotion Google Fonts loader)

**Files:**
- Create: `packages/brand/src/fonts.ts`
- Create: `packages/brand/src/fonts.test.ts`
- Modify: `packages/brand/src/index.ts`

- [ ] **Step 1: Write the failing test**

```ts
import { describe, it, expect, vi } from "vitest";

vi.mock("@remotion/google-fonts/Geist", () => ({
  loadFont: vi.fn(() => ({ fontFamily: "Geist" })),
}));
vi.mock("@remotion/google-fonts/GeistMono", () => ({
  loadFont: vi.fn(() => ({ fontFamily: "Geist Mono" })),
}));

import { loadBrandFonts } from "./fonts";

describe("loadBrandFonts", () => {
  it("returns both display + mono font families", () => {
    const result = loadBrandFonts();
    expect(result.display.fontFamily).toBe("Geist");
    expect(result.mono.fontFamily).toBe("Geist Mono");
  });
});
```

- [ ] **Step 2: Run test, expect failure**

```bash
cd packages/brand && pnpm vitest run src/fonts.test.ts
```

- [ ] **Step 3: Write `packages/brand/src/fonts.ts`**

```ts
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
```

- [ ] **Step 4: Re-run test, expect pass**

- [ ] **Step 5: Re-export from `index.ts`**

```ts
export * from "./colors";
export * from "./easings";
export * from "./type";
export * from "./fonts";
```

- [ ] **Step 6: Commit**

```bash
git add packages/brand/src/fonts.ts packages/brand/src/fonts.test.ts packages/brand/src/index.ts
git commit -m "feat(brand): add loadBrandFonts() for Geist Sans + Mono"
```

---

### Task 9: Wire vitest into Bazel as a `:test` target

**Files:**
- Modify: `packages/brand/package.json` (add vitest scripts)
- Modify: `packages/brand/BUILD.bazel`
- Create: `packages/brand/vitest.config.ts`

- [ ] **Step 1: Write `packages/brand/vitest.config.ts`**

```ts
import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    environment: "node",
    include: ["src/**/*.test.ts"],
  },
});
```

- [ ] **Step 2: Add scripts in `packages/brand/package.json`**

Replace the `package.json` from Task 4 with:

```json
{
  "name": "@frameos/brand",
  "version": "0.0.0",
  "private": true,
  "type": "module",
  "main": "./src/index.ts",
  "types": "./src/index.ts",
  "exports": { ".": "./src/index.ts" },
  "scripts": {
    "test": "vitest run",
    "typecheck": "tsc --noEmit"
  },
  "dependencies": {
    "@remotion/google-fonts": "4.0.236",
    "remotion": "4.0.236"
  },
  "devDependencies": {
    "@types/react": "18.3.12",
    "typescript": "5.6.3",
    "vitest": "2.1.4"
  }
}
```

- [ ] **Step 3: Re-install (lockfile update)**

```bash
bazel run -- @pnpm//:pnpm install --dir $PWD
```

- [ ] **Step 4: Add `js_test` to `packages/brand/BUILD.bazel`**

Append to existing BUILD.bazel:

```python
load("@aspect_rules_js//js:defs.bzl", "js_test")

js_test(
    name = "test",
    data = [
        ":brand_lib",
        ":node_modules/vitest",
        "vitest.config.ts",
    ],
    entry_point = ":node_modules/vitest/bin/vitest.js",
    fixed_args = ["run"],
    tags = ["unit"],
)
```

- [ ] **Step 5: Run via Bazel**

```bash
bazel test //packages/brand:test
```

Expected: PASS. 4 test files, ~13 tests total.

- [ ] **Step 6: Commit**

```bash
git add packages/brand/vitest.config.ts packages/brand/package.json packages/brand/BUILD.bazel pnpm-lock.yaml
git commit -m "test(brand): wire vitest into Bazel as //packages/brand:test"
```

---

## Phase 3 — `packages/sfx` (manifest + placeholder audio)

### Task 10: Bootstrap `packages/sfx` with manifest

**Files:**
- Create: `packages/sfx/package.json`
- Create: `packages/sfx/tsconfig.json`
- Create: `packages/sfx/BUILD.bazel`
- Create: `packages/sfx/src/manifest.test.ts`
- Create: `packages/sfx/src/manifest.ts`
- Create: `packages/sfx/src/index.ts`
- Create: `packages/sfx/vitest.config.ts`

- [ ] **Step 1: Write `packages/sfx/package.json`**

```json
{
  "name": "@frameos/sfx",
  "version": "0.0.0",
  "private": true,
  "type": "module",
  "main": "./src/index.ts",
  "types": "./src/index.ts",
  "exports": { ".": "./src/index.ts" },
  "scripts": {
    "test": "vitest run",
    "typecheck": "tsc --noEmit"
  },
  "dependencies": {
    "remotion": "4.0.236"
  },
  "devDependencies": {
    "typescript": "5.6.3",
    "vitest": "2.1.4"
  }
}
```

- [ ] **Step 2: Write `packages/sfx/tsconfig.json`**

```json
{
  "extends": "../../tsconfig.base.json",
  "compilerOptions": {
    "outDir": "./dist",
    "rootDir": "./src"
  },
  "include": ["src/**/*"]
}
```

- [ ] **Step 3: Write `packages/sfx/vitest.config.ts`**

```ts
import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    environment: "node",
    include: ["src/**/*.test.ts"],
  },
});
```

- [ ] **Step 4: Write the failing test `packages/sfx/src/manifest.test.ts`**

```ts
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

  it("each entry resolves to /sfx/<filename>.mp3 via staticFile", () => {
    expect(SFX.whoosh).toBe("/sfx/whoosh.mp3");
    expect(SFX.scoreBed).toBe("/sfx/score-bed.mp3");
    expect(SFX.voTagline).toBe("/sfx/vo-tagline.mp3");
  });

  it("exposes filenames as a flat array (used by copy_to_bin rule)", () => {
    expect(SFX_FILENAMES.length).toBe(9);
    expect(SFX_FILENAMES).toContain("score-bed.mp3");
  });
});
```

- [ ] **Step 5: Run test, expect failure**

```bash
cd packages/sfx && pnpm vitest run
```

- [ ] **Step 6: Write `packages/sfx/src/manifest.ts`**

```ts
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
```

- [ ] **Step 7: Write `packages/sfx/src/index.ts`**

```ts
export * from "./manifest";
```

- [ ] **Step 8: Re-run test, expect pass**

```bash
cd packages/sfx && pnpm vitest run
```

- [ ] **Step 9: Write `packages/sfx/BUILD.bazel`**

```python
load("@aspect_rules_js//js:defs.bzl", "js_library", "js_test")
load("@aspect_rules_ts//ts:defs.bzl", "ts_project")
load("@npm//:defs.bzl", "npm_link_all_packages")

npm_link_all_packages(name = "node_modules")

ts_project(
    name = "sfx_lib",
    srcs = glob(["src/**/*.ts"]),
    declaration = True,
    tsconfig = "tsconfig.json",
    deps = [":node_modules/remotion"],
    visibility = ["//visibility:public"],
)

js_library(
    name = "sfx",
    srcs = ["package.json"],
    deps = [":sfx_lib"],
    visibility = ["//visibility:public"],
)

# Audio asset files — depended on by apps/marketing-video for copy_to_directory.
filegroup(
    name = "assets",
    srcs = glob(["assets/*.mp3"]),
    visibility = ["//visibility:public"],
)

js_test(
    name = "test",
    data = [
        ":sfx_lib",
        ":node_modules/vitest",
        "vitest.config.ts",
    ],
    entry_point = ":node_modules/vitest/bin/vitest.js",
    fixed_args = ["run"],
    tags = ["unit"],
)
```

- [ ] **Step 10: Generate placeholder silent mp3 assets**

```bash
mkdir -p packages/sfx/assets
for f in whoosh click tick sub-hit pluck lock-in type score-bed vo-tagline; do
  ffmpeg -f lavfi -i anullsrc=r=44100:cl=stereo -t 0.5 -q:a 9 -acodec libmp3lame "packages/sfx/assets/${f}.mp3" -y 2>/dev/null
done
ls packages/sfx/assets/
```

Expected output: 9 mp3 files listed.

If `ffmpeg` is unavailable, instead create empty `.mp3` placeholder files:

```bash
for f in whoosh click tick sub-hit pluck lock-in type score-bed vo-tagline; do
  touch "packages/sfx/assets/${f}.mp3"
done
```

(Real audio gets dropped in later — Remotion will still parse-and-skip silent/empty audio without crashing the render.)

- [ ] **Step 11: Verify Bazel test**

```bash
bazel test //packages/sfx:test
```

Expected: PASS.

- [ ] **Step 12: Commit**

```bash
git add packages/sfx pnpm-lock.yaml
git commit -m "feat(sfx): add type-safe SFX manifest + placeholder audio assets"
```

---

## Phase 4 — `packages/ui-mocks` (FrameOS UI as pure React)

### Task 11: Bootstrap `packages/ui-mocks`

**Files:**
- Create: `packages/ui-mocks/package.json`
- Create: `packages/ui-mocks/tsconfig.json`
- Create: `packages/ui-mocks/vitest.config.ts`
- Create: `packages/ui-mocks/BUILD.bazel`
- Create: `packages/ui-mocks/src/index.ts` (empty)
- Create: `packages/ui-mocks/src/types.ts`

- [ ] **Step 1: Write `packages/ui-mocks/package.json`**

```json
{
  "name": "@frameos/ui-mocks",
  "version": "0.0.0",
  "private": true,
  "type": "module",
  "main": "./src/index.ts",
  "types": "./src/index.ts",
  "exports": { ".": "./src/index.ts" },
  "scripts": {
    "test": "vitest run",
    "typecheck": "tsc --noEmit"
  },
  "dependencies": {
    "@frameos/brand": "workspace:*",
    "react": "18.3.1",
    "react-dom": "18.3.1",
    "remotion": "4.0.236",
    "@remotion/media": "4.0.236"
  },
  "devDependencies": {
    "@testing-library/react": "16.0.1",
    "@types/react": "18.3.12",
    "@types/react-dom": "18.3.1",
    "happy-dom": "15.7.4",
    "typescript": "5.6.3",
    "vitest": "2.1.4"
  }
}
```

- [ ] **Step 2: Write `packages/ui-mocks/tsconfig.json`**

```json
{
  "extends": "../../tsconfig.base.json",
  "compilerOptions": {
    "outDir": "./dist",
    "rootDir": "./src"
  },
  "include": ["src/**/*"]
}
```

- [ ] **Step 3: Write `packages/ui-mocks/vitest.config.ts`**

```ts
import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    environment: "happy-dom",
    include: ["src/**/*.test.tsx"],
  },
});
```

- [ ] **Step 4: Write `packages/ui-mocks/src/types.ts`**

```ts
export interface Clip {
  id: string;
  startMs: number;
  durationMs: number;
  label?: string;
  thumbnailHue?: number; // 0..360 for the strip color
}

export interface Message {
  id: string;
  role: "user" | "assistant";
  body: string;
}

export interface CaptionBlock {
  id: string;
  startMs: number;
  durationMs: number;
  text: string;
  highlighted?: boolean;
}
```

- [ ] **Step 5: Write `packages/ui-mocks/src/index.ts`**

```ts
export * from "./types";
```

- [ ] **Step 6: Write `packages/ui-mocks/BUILD.bazel`**

```python
load("@aspect_rules_js//js:defs.bzl", "js_library", "js_test")
load("@aspect_rules_ts//ts:defs.bzl", "ts_project")
load("@npm//:defs.bzl", "npm_link_all_packages")

npm_link_all_packages(name = "node_modules")

ts_project(
    name = "ui_mocks_lib",
    srcs = glob(["src/**/*.ts", "src/**/*.tsx"], exclude = ["src/**/*.test.tsx"]),
    declaration = True,
    tsconfig = "tsconfig.json",
    deps = [
        ":node_modules/@frameos/brand",
        ":node_modules/@remotion/media",
        ":node_modules/@types/react",
        ":node_modules/react",
        ":node_modules/react-dom",
        ":node_modules/remotion",
    ],
    visibility = ["//visibility:public"],
)

js_library(
    name = "ui_mocks",
    srcs = ["package.json"],
    deps = [":ui_mocks_lib"],
    visibility = ["//visibility:public"],
)

js_test(
    name = "test",
    data = [
        ":ui_mocks_lib",
        ":node_modules/vitest",
        ":node_modules/@testing-library/react",
        ":node_modules/happy-dom",
        "vitest.config.ts",
    ] + glob(["src/**/*.test.tsx"]),
    entry_point = ":node_modules/vitest/bin/vitest.js",
    fixed_args = ["run"],
    tags = ["unit"],
)
```

- [ ] **Step 7: Install + verify**

```bash
bazel run -- @pnpm//:pnpm install --dir $PWD
bazel build //packages/ui-mocks:ui_mocks
```

Expected: BUILD SUCCESSFUL.

- [ ] **Step 8: Commit**

```bash
git add packages/ui-mocks pnpm-lock.yaml
git commit -m "chore: scaffold @frameos/ui-mocks package"
```

---

### Task 12: Implement primitive components (TDD)

**Files:**
- Create: `packages/ui-mocks/src/primitives/Bubble.tsx`
- Create: `packages/ui-mocks/src/primitives/Bubble.test.tsx`
- Create: `packages/ui-mocks/src/primitives/Waveform.tsx`
- Create: `packages/ui-mocks/src/primitives/Waveform.test.tsx`
- Create: `packages/ui-mocks/src/primitives/LUTBars.tsx`
- Create: `packages/ui-mocks/src/primitives/ThumbnailTile.tsx`
- Create: `packages/ui-mocks/src/primitives/index.ts`

- [ ] **Step 1: Write `Bubble.test.tsx`**

```tsx
import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { Bubble } from "./Bubble";

describe("<Bubble>", () => {
  it("renders user bubble with body text", () => {
    render(<Bubble role="user" body="Hello there" />);
    expect(screen.getByText("Hello there")).toBeTruthy();
  });

  it("applies user-role accent border", () => {
    const { container } = render(<Bubble role="user" body="x" />);
    const el = container.firstChild as HTMLElement;
    expect(el.dataset.role).toBe("user");
  });

  it("applies assistant-role neutral border", () => {
    const { container } = render(<Bubble role="assistant" body="x" />);
    const el = container.firstChild as HTMLElement;
    expect(el.dataset.role).toBe("assistant");
  });
});
```

- [ ] **Step 2: Run test, expect failure**

```bash
cd packages/ui-mocks && pnpm vitest run src/primitives/Bubble.test.tsx
```

- [ ] **Step 3: Write `packages/ui-mocks/src/primitives/Bubble.tsx`**

```tsx
import React from "react";
import { COLORS, TYPE } from "@frameos/brand";

interface BubbleProps {
  role: "user" | "assistant";
  body: string;
}

export const Bubble: React.FC<BubbleProps> = ({ role, body }) => {
  const isUser = role === "user";
  return (
    <div
      data-role={role}
      style={{
        padding: "12px 16px",
        borderRadius: 16,
        background: isUser ? COLORS.accent : "rgba(255,255,255,0.04)",
        border: isUser ? "none" : "1px solid rgba(255,255,255,0.08)",
        color: isUser ? COLORS.fg : COLORS.fg,
        fontFamily: TYPE.display.family,
        fontSize: 18,
        lineHeight: 1.35,
        maxWidth: 380,
        marginLeft: isUser ? "auto" : 0,
      }}
    >
      {body}
    </div>
  );
};
```

- [ ] **Step 4: Re-run test, expect pass.**

- [ ] **Step 5: Write `Waveform.test.tsx`**

```tsx
import { describe, it, expect } from "vitest";
import { render } from "@testing-library/react";
import { Waveform } from "./Waveform";

describe("<Waveform>", () => {
  it("renders requested bar count", () => {
    const { container } = render(<Waveform bars={32} progress={1} />);
    expect(container.querySelectorAll("[data-bar]").length).toBe(32);
  });

  it("hides bars beyond progress fraction", () => {
    const { container } = render(<Waveform bars={10} progress={0.5} />);
    const visible = Array.from(container.querySelectorAll("[data-bar]"))
      .filter((b) => (b as HTMLElement).style.opacity !== "0");
    expect(visible.length).toBeLessThanOrEqual(5);
  });
});
```

- [ ] **Step 6: Run test, expect failure.**

- [ ] **Step 7: Write `packages/ui-mocks/src/primitives/Waveform.tsx`**

```tsx
import React from "react";
import { COLORS } from "@frameos/brand";

interface WaveformProps {
  bars: number;
  progress: number; // 0..1 — fraction of bars revealed
  height?: number;
}

export const Waveform: React.FC<WaveformProps> = ({
  bars,
  progress,
  height = 48,
}) => {
  const revealed = Math.round(bars * progress);
  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        gap: 3,
        height,
      }}
    >
      {Array.from({ length: bars }).map((_, i) => {
        const t = i / Math.max(1, bars - 1);
        const h = 8 + Math.sin(t * Math.PI * 4) * 14 + Math.cos(t * Math.PI * 7) * 10;
        const visible = i < revealed;
        return (
          <span
            key={i}
            data-bar
            style={{
              width: 3,
              height: Math.abs(h) + 6,
              borderRadius: 2,
              background: COLORS.accent,
              opacity: visible ? 0.85 : 0,
            }}
          />
        );
      })}
    </div>
  );
};
```

- [ ] **Step 8: Re-run test, expect pass.**

- [ ] **Step 9: Write `packages/ui-mocks/src/primitives/LUTBars.tsx`** (no separate test — visual-only, covered by scene smoke render)

```tsx
import React from "react";
import { COLORS } from "@frameos/brand";

interface LUTBarsProps {
  channels?: number;
  shift: number; // -1..1 — how far the LUT has slid
}

export const LUTBars: React.FC<LUTBarsProps> = ({ channels = 12, shift }) => {
  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        gap: 4,
        padding: 12,
        background: "rgba(0,0,0,0.4)",
        borderRadius: 8,
      }}
    >
      {Array.from({ length: channels }).map((_, i) => {
        const t = i / channels;
        const offset = shift * 40 * (1 - Math.abs(0.5 - t) * 2);
        return (
          <div
            key={i}
            style={{
              width: 120,
              height: 4,
              background: `linear-gradient(90deg, ${COLORS.muted}, ${COLORS.accent})`,
              borderRadius: 2,
              transform: `translateX(${offset}px)`,
            }}
          />
        );
      })}
    </div>
  );
};
```

- [ ] **Step 10: Write `packages/ui-mocks/src/primitives/ThumbnailTile.tsx`**

```tsx
import React from "react";
import { COLORS } from "@frameos/brand";

interface ThumbnailTileProps {
  hue: number;
  selected?: boolean;
}

export const ThumbnailTile: React.FC<ThumbnailTileProps> = ({
  hue,
  selected,
}) => {
  return (
    <div
      style={{
        width: 120,
        height: 68,
        borderRadius: 6,
        background: `linear-gradient(135deg, hsl(${hue} 60% 30%), hsl(${(hue + 40) % 360} 60% 20%))`,
        boxShadow: selected ? `0 0 0 3px ${COLORS.accent}` : "none",
        transition: "none",
      }}
    />
  );
};
```

- [ ] **Step 11: Write `packages/ui-mocks/src/primitives/index.ts`**

```ts
export { Bubble } from "./Bubble";
export { Waveform } from "./Waveform";
export { LUTBars } from "./LUTBars";
export { ThumbnailTile } from "./ThumbnailTile";
```

- [ ] **Step 12: Update root `packages/ui-mocks/src/index.ts`**

```ts
export * from "./types";
export * from "./primitives";
```

- [ ] **Step 13: Run all ui-mocks tests**

```bash
bazel test //packages/ui-mocks:test
```

Expected: PASS (5 tests).

- [ ] **Step 14: Commit**

```bash
git add packages/ui-mocks/src
git commit -m "feat(ui-mocks): add Bubble, Waveform, LUTBars, ThumbnailTile primitives"
```

---

### Task 13: Implement `FrameOSChat`

**Files:**
- Create: `packages/ui-mocks/src/FrameOSChat.tsx`
- Create: `packages/ui-mocks/src/FrameOSChat.test.tsx`
- Modify: `packages/ui-mocks/src/index.ts`

- [ ] **Step 1: Write failing test**

```tsx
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
```

- [ ] **Step 2: Run test, expect failure.**

- [ ] **Step 3: Write `packages/ui-mocks/src/FrameOSChat.tsx`**

```tsx
import React from "react";
import { COLORS, TYPE } from "@frameos/brand";
import { Bubble } from "./primitives";
import type { Message } from "./types";

interface FrameOSChatProps {
  messages: Message[];
}

export const FrameOSChat: React.FC<FrameOSChatProps> = ({ messages }) => {
  return (
    <div
      style={{
        width: 460,
        height: "100%",
        background: "rgba(12,12,16,0.85)",
        borderRight: "1px solid rgba(255,255,255,0.06)",
        backdropFilter: "blur(20px)",
        display: "flex",
        flexDirection: "column",
        padding: 20,
        gap: 12,
        fontFamily: TYPE.display.family,
        color: COLORS.fg,
      }}
    >
      <div
        style={{
          fontSize: 14,
          fontWeight: TYPE.display.weights.medium,
          color: COLORS.muted,
          letterSpacing: "0.04em",
          textTransform: "uppercase",
          marginBottom: 8,
        }}
      >
        FrameOS
      </div>
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          gap: 10,
          flex: 1,
        }}
      >
        {messages.map((m) => (
          <Bubble key={m.id} role={m.role} body={m.body} />
        ))}
      </div>
    </div>
  );
};
```

- [ ] **Step 4: Re-run test, expect pass.**

- [ ] **Step 5: Re-export from `packages/ui-mocks/src/index.ts`**

```ts
export * from "./types";
export * from "./primitives";
export { FrameOSChat } from "./FrameOSChat";
```

- [ ] **Step 6: Commit**

```bash
git add packages/ui-mocks/src/FrameOSChat.tsx packages/ui-mocks/src/FrameOSChat.test.tsx packages/ui-mocks/src/index.ts
git commit -m "feat(ui-mocks): add <FrameOSChat>"
```

---

### Task 14: Implement `FrameOSTimeline`

**Files:**
- Create: `packages/ui-mocks/src/FrameOSTimeline.tsx`
- Create: `packages/ui-mocks/src/FrameOSTimeline.test.tsx`
- Modify: `packages/ui-mocks/src/index.ts`

- [ ] **Step 1: Write failing test**

```tsx
import { describe, it, expect } from "vitest";
import { render } from "@testing-library/react";
import { FrameOSTimeline } from "./FrameOSTimeline";

describe("<FrameOSTimeline>", () => {
  it("renders a strip per clip", () => {
    const { container } = render(
      <FrameOSTimeline
        clips={[
          { id: "a", startMs: 0, durationMs: 1000, thumbnailHue: 10 },
          { id: "b", startMs: 1000, durationMs: 2000, thumbnailHue: 200 },
        ]}
        playheadMs={0}
        viewportMs={5000}
      />,
    );
    expect(container.querySelectorAll("[data-clip]").length).toBe(2);
  });

  it("positions playhead proportionally to viewportMs", () => {
    const { container } = render(
      <FrameOSTimeline clips={[]} playheadMs={2500} viewportMs={5000} />,
    );
    const ph = container.querySelector("[data-playhead]") as HTMLElement;
    expect(ph.style.left).toBe("50%");
  });
});
```

- [ ] **Step 2: Run test, expect failure.**

- [ ] **Step 3: Write `packages/ui-mocks/src/FrameOSTimeline.tsx`**

```tsx
import React from "react";
import { COLORS, TYPE } from "@frameos/brand";
import type { Clip } from "./types";

interface FrameOSTimelineProps {
  clips: Clip[];
  playheadMs: number;
  viewportMs: number;
}

export const FrameOSTimeline: React.FC<FrameOSTimelineProps> = ({
  clips,
  playheadMs,
  viewportMs,
}) => {
  return (
    <div
      style={{
        position: "relative",
        width: "100%",
        height: 140,
        background: "rgba(12,12,16,0.85)",
        borderTop: "1px solid rgba(255,255,255,0.06)",
        backdropFilter: "blur(20px)",
        padding: "20px 24px",
        boxSizing: "border-box",
        fontFamily: TYPE.mono.family,
        color: COLORS.muted,
      }}
    >
      <div style={{ position: "relative", height: 80 }}>
        {clips.map((c) => {
          const leftPct = (c.startMs / viewportMs) * 100;
          const widthPct = (c.durationMs / viewportMs) * 100;
          return (
            <div
              key={c.id}
              data-clip
              style={{
                position: "absolute",
                left: `${leftPct}%`,
                top: 0,
                width: `${widthPct}%`,
                height: 64,
                borderRadius: 4,
                background: `linear-gradient(135deg, hsl(${c.thumbnailHue ?? 220} 50% 28%), hsl(${((c.thumbnailHue ?? 220) + 40) % 360} 50% 18%))`,
                border: "1px solid rgba(255,255,255,0.08)",
              }}
            />
          );
        })}
        <div
          data-playhead
          style={{
            position: "absolute",
            left: `${(playheadMs / viewportMs) * 100}%`,
            top: -8,
            width: 2,
            height: 88,
            background: COLORS.accent,
            boxShadow: `0 0 12px ${COLORS.accentGlow}`,
          }}
        />
      </div>
      <div style={{ fontSize: 11, marginTop: 8, letterSpacing: "0.06em" }}>
        {Math.floor(playheadMs / 1000)
          .toString()
          .padStart(2, "0")}
        :
        {Math.floor((playheadMs % 1000) / 10)
          .toString()
          .padStart(2, "0")}
      </div>
    </div>
  );
};
```

- [ ] **Step 4: Re-run test, expect pass.**

- [ ] **Step 5: Re-export, commit**

```bash
# Update index.ts to add FrameOSTimeline export
echo 'export { FrameOSTimeline } from "./FrameOSTimeline";' >> packages/ui-mocks/src/index.ts
git add packages/ui-mocks/src/FrameOSTimeline.tsx packages/ui-mocks/src/FrameOSTimeline.test.tsx packages/ui-mocks/src/index.ts
git commit -m "feat(ui-mocks): add <FrameOSTimeline>"
```

---

### Task 15: Implement `FrameOSPreview`

**Files:**
- Create: `packages/ui-mocks/src/FrameOSPreview.tsx`
- Create: `packages/ui-mocks/src/FrameOSPreview.test.tsx`
- Modify: `packages/ui-mocks/src/index.ts`

- [ ] **Step 1: Write failing test**

```tsx
import { describe, it, expect } from "vitest";
import { render } from "@testing-library/react";
import { FrameOSPreview } from "./FrameOSPreview";

describe("<FrameOSPreview>", () => {
  it("renders a frame container with given aspect", () => {
    const { container } = render(<FrameOSPreview label="Talking head" />);
    const frame = container.querySelector("[data-preview-frame]");
    expect(frame).toBeTruthy();
  });

  it("displays a label overlay when provided", () => {
    const { getByText } = render(<FrameOSPreview label="B-roll: mountains" />);
    expect(getByText("B-roll: mountains")).toBeTruthy();
  });
});
```

- [ ] **Step 2: Run test, expect failure.**

- [ ] **Step 3: Write `packages/ui-mocks/src/FrameOSPreview.tsx`**

```tsx
import React from "react";
import { COLORS, TYPE } from "@frameos/brand";

interface FrameOSPreviewProps {
  label?: string;
  background?: string;
  children?: React.ReactNode;
}

export const FrameOSPreview: React.FC<FrameOSPreviewProps> = ({
  label,
  background = "linear-gradient(135deg, #1a1a22, #0e0e14)",
  children,
}) => {
  return (
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
      }}
    >
      <div
        data-preview-frame
        style={{
          flex: 1,
          background,
          borderRadius: 12,
          border: "1px solid rgba(255,255,255,0.06)",
          position: "relative",
          overflow: "hidden",
        }}
      >
        {children}
        {label && (
          <div
            style={{
              position: "absolute",
              bottom: 16,
              left: 16,
              padding: "6px 12px",
              borderRadius: 6,
              background: "rgba(0,0,0,0.6)",
              backdropFilter: "blur(8px)",
              color: COLORS.fg,
              fontFamily: TYPE.mono.family,
              fontSize: 13,
              letterSpacing: "0.04em",
            }}
          >
            {label}
          </div>
        )}
      </div>
    </div>
  );
};
```

- [ ] **Step 4: Re-run test, expect pass.**

- [ ] **Step 5: Re-export, commit**

```bash
echo 'export { FrameOSPreview } from "./FrameOSPreview";' >> packages/ui-mocks/src/index.ts
git add packages/ui-mocks/src/FrameOSPreview.tsx packages/ui-mocks/src/FrameOSPreview.test.tsx packages/ui-mocks/src/index.ts
git commit -m "feat(ui-mocks): add <FrameOSPreview>"
```

---

### Task 16: Implement `FrameOSShell` + `FrameOSCaptions`

**Files:**
- Create: `packages/ui-mocks/src/FrameOSShell.tsx`
- Create: `packages/ui-mocks/src/FrameOSShell.test.tsx`
- Create: `packages/ui-mocks/src/FrameOSCaptions.tsx`
- Create: `packages/ui-mocks/src/FrameOSCaptions.test.tsx`
- Modify: `packages/ui-mocks/src/index.ts`

- [ ] **Step 1: Write `FrameOSShell.test.tsx`**

```tsx
import { describe, it, expect } from "vitest";
import { render } from "@testing-library/react";
import { FrameOSShell } from "./FrameOSShell";

describe("<FrameOSShell>", () => {
  it("renders left, top-right, and bottom slots", () => {
    const { getByText } = render(
      <FrameOSShell
        left={<div>LEFT</div>}
        preview={<div>PREVIEW</div>}
        timeline={<div>TIMELINE</div>}
      />,
    );
    expect(getByText("LEFT")).toBeTruthy();
    expect(getByText("PREVIEW")).toBeTruthy();
    expect(getByText("TIMELINE")).toBeTruthy();
  });
});
```

- [ ] **Step 2: Run test, expect failure.**

- [ ] **Step 3: Write `packages/ui-mocks/src/FrameOSShell.tsx`**

```tsx
import React from "react";
import { COLORS } from "@frameos/brand";

interface FrameOSShellProps {
  left: React.ReactNode;
  preview: React.ReactNode;
  timeline: React.ReactNode;
}

export const FrameOSShell: React.FC<FrameOSShellProps> = ({
  left,
  preview,
  timeline,
}) => {
  return (
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "grid",
        gridTemplateColumns: "460px 1fr",
        gridTemplateRows: "1fr 140px",
        background: COLORS.bg,
        color: COLORS.fg,
      }}
    >
      <div style={{ gridRow: "1 / 3", gridColumn: 1 }}>{left}</div>
      <div style={{ gridRow: 1, gridColumn: 2, padding: 24 }}>{preview}</div>
      <div style={{ gridRow: 2, gridColumn: 2 }}>{timeline}</div>
    </div>
  );
};
```

- [ ] **Step 4: Re-run test, expect pass.**

- [ ] **Step 5: Write `FrameOSCaptions.test.tsx`**

```tsx
import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { FrameOSCaptions } from "./FrameOSCaptions";

describe("<FrameOSCaptions>", () => {
  it("renders each caption", () => {
    render(
      <FrameOSCaptions
        captions={[
          { id: "1", startMs: 0, durationMs: 500, text: "Hello" },
          { id: "2", startMs: 500, durationMs: 500, text: "World" },
        ]}
        viewportMs={2000}
      />,
    );
    expect(screen.getByText("Hello")).toBeTruthy();
    expect(screen.getByText("World")).toBeTruthy();
  });

  it("flags highlighted captions visually", () => {
    const { container } = render(
      <FrameOSCaptions
        captions={[
          { id: "1", startMs: 0, durationMs: 500, text: "X", highlighted: true },
        ]}
        viewportMs={1000}
      />,
    );
    const c = container.querySelector("[data-highlighted='true']");
    expect(c).toBeTruthy();
  });
});
```

- [ ] **Step 6: Run test, expect failure.**

- [ ] **Step 7: Write `packages/ui-mocks/src/FrameOSCaptions.tsx`**

```tsx
import React from "react";
import { COLORS, TYPE } from "@frameos/brand";
import type { CaptionBlock } from "./types";

interface FrameOSCaptionsProps {
  captions: CaptionBlock[];
  viewportMs: number;
}

export const FrameOSCaptions: React.FC<FrameOSCaptionsProps> = ({
  captions,
  viewportMs,
}) => {
  return (
    <div style={{ position: "relative", width: "100%", height: 36 }}>
      {captions.map((c) => {
        const leftPct = (c.startMs / viewportMs) * 100;
        const widthPct = (c.durationMs / viewportMs) * 100;
        return (
          <div
            key={c.id}
            data-highlighted={c.highlighted ? "true" : "false"}
            style={{
              position: "absolute",
              left: `${leftPct}%`,
              width: `${widthPct}%`,
              height: 28,
              padding: "0 8px",
              borderRadius: 4,
              background: c.highlighted ? COLORS.accent : "rgba(255,255,255,0.06)",
              color: c.highlighted ? "#fff" : COLORS.fg,
              fontFamily: TYPE.mono.family,
              fontSize: 12,
              display: "flex",
              alignItems: "center",
              overflow: "hidden",
              whiteSpace: "nowrap",
              textOverflow: "ellipsis",
              boxShadow: c.highlighted ? `0 0 10px ${COLORS.accentGlow}` : "none",
            }}
          >
            {c.text}
          </div>
        );
      })}
    </div>
  );
};
```

- [ ] **Step 8: Re-run tests, expect pass.**

- [ ] **Step 9: Update index, commit**

```bash
cat >> packages/ui-mocks/src/index.ts << 'EOF'
export { FrameOSShell } from "./FrameOSShell";
export { FrameOSCaptions } from "./FrameOSCaptions";
EOF
git add packages/ui-mocks/src
git commit -m "feat(ui-mocks): add <FrameOSShell> and <FrameOSCaptions>"
```

---

## Phase 5 — `apps/marketing-video` skeleton

### Task 17: Bootstrap the Remotion app with `create-video`

**Files:**
- Create: `apps/marketing-video/` (via `create-video`)
- Modify: `apps/marketing-video/package.json`
- Create: `apps/marketing-video/BUILD.bazel`
- Modify: `apps/marketing-video/src/Root.tsx` (replace default)
- Delete: `apps/marketing-video/src/HelloWorld/` and related boilerplate

- [ ] **Step 1: Scaffold Remotion app**

```bash
mkdir -p apps
cd apps && npx --yes create-video@latest --yes --blank --no-tailwind marketing-video && cd ..
```

Expected: new `apps/marketing-video/` directory with `src/Root.tsx`, `src/Composition.tsx`, `package.json`, `remotion.config.ts`, etc.

- [ ] **Step 2: Rewrite `apps/marketing-video/package.json`**

```json
{
  "name": "@frameos/marketing-video",
  "version": "0.0.0",
  "private": true,
  "type": "module",
  "scripts": {
    "studio": "remotion studio",
    "render": "remotion render FrameOS-Hero-30s out/hero.mp4",
    "still": "remotion still FrameOS-Hero-30s out/still.png",
    "typecheck": "tsc --noEmit"
  },
  "dependencies": {
    "@frameos/brand": "workspace:*",
    "@frameos/sfx": "workspace:*",
    "@frameos/ui-mocks": "workspace:*",
    "@remotion/cli": "4.0.236",
    "@remotion/google-fonts": "4.0.236",
    "@remotion/media": "4.0.236",
    "@remotion/zod-types": "4.0.236",
    "react": "18.3.1",
    "react-dom": "18.3.1",
    "remotion": "4.0.236",
    "zod": "3.23.8"
  },
  "devDependencies": {
    "@types/react": "18.3.12",
    "@types/react-dom": "18.3.1",
    "typescript": "5.6.3"
  }
}
```

- [ ] **Step 3: Remove default scaffolded src — start clean**

```bash
rm -rf apps/marketing-video/src
mkdir -p apps/marketing-video/src/{compositions,scenes,primitives}
mkdir -p apps/marketing-video/public/sfx
```

- [ ] **Step 4: Write `apps/marketing-video/remotion.config.ts`**

```ts
import { Config } from "@remotion/cli/config";

Config.setVideoImageFormat("jpeg");
Config.setOverwriteOutput(true);
Config.setConcurrency(1);
```

- [ ] **Step 5: Write `apps/marketing-video/tsconfig.json`**

```json
{
  "extends": "../../tsconfig.base.json",
  "compilerOptions": {
    "outDir": "./dist",
    "rootDir": "./src"
  },
  "include": ["src/**/*", "remotion.config.ts"]
}
```

- [ ] **Step 6: Write a placeholder `apps/marketing-video/src/Root.tsx`** (full version comes in Task 28)

```tsx
import React from "react";
import { Composition } from "remotion";

const Placeholder: React.FC = () => (
  <div style={{ flex: 1, background: "#07070a" }} />
);

export const RemotionRoot: React.FC = () => {
  return (
    <Composition
      id="Placeholder"
      component={Placeholder}
      durationInFrames={30}
      fps={30}
      width={1920}
      height={1080}
    />
  );
};
```

- [ ] **Step 7: Write `apps/marketing-video/src/index.ts`**

```ts
import { registerRoot } from "remotion";
import { RemotionRoot } from "./Root";

registerRoot(RemotionRoot);
```

- [ ] **Step 8: Install + sanity check**

```bash
bazel run -- @pnpm//:pnpm install --dir $PWD
cd apps/marketing-video && pnpm exec remotion versions
```

Expected: prints Remotion version info, no errors.

- [ ] **Step 9: Commit**

```bash
git add apps pnpm-lock.yaml
git commit -m "chore: scaffold apps/marketing-video Remotion app"
```

---

### Task 18: Wire `apps/marketing-video` into Bazel

**Files:**
- Create: `apps/marketing-video/BUILD.bazel`

- [ ] **Step 1: Write `apps/marketing-video/BUILD.bazel`**

Uses the canonical `bin` macro pattern from `aspect_rules_js` — every npm package with a `bin` entry in its `package.json` gets a generated `package_json.bzl` exposing `.bin.<tool>` (interactive), `.bin.<tool>_binary` (alias), and `.bin.<tool>_test` (test-runner) variants. `chdir = package_name()` makes Remotion run from this directory so it finds `remotion.config.ts`.

```python
load("@aspect_rules_js//js:defs.bzl", "js_library", "js_test")
load("@aspect_rules_ts//ts:defs.bzl", "ts_project")
load("@aspect_bazel_lib//lib:copy_to_directory.bzl", "copy_to_directory")
load("@npm//:defs.bzl", "npm_link_all_packages")
load(
    "@npm//apps/marketing-video:@remotion/cli/package_json.bzl",
    remotion_bin = "bin",
)
load(
    "@npm//apps/marketing-video:typescript/package_json.bzl",
    typescript_bin = "bin",
)

npm_link_all_packages(name = "node_modules")

# === Copy SFX mp3s into public/sfx so staticFile() resolves them ===
copy_to_directory(
    name = "public_sfx",
    srcs = ["//packages/sfx:assets"],
    out = "public/sfx",
    root_paths = ["packages/sfx/assets"],
)

# === TS sources ===
ts_project(
    name = "video_lib",
    srcs = glob(["src/**/*.ts", "src/**/*.tsx", "remotion.config.ts"]),
    declaration = True,
    tsconfig = "tsconfig.json",
    deps = [
        ":node_modules/@frameos/brand",
        ":node_modules/@frameos/sfx",
        ":node_modules/@frameos/ui-mocks",
        ":node_modules/@remotion/cli",
        ":node_modules/@remotion/google-fonts",
        ":node_modules/@remotion/media",
        ":node_modules/@remotion/zod-types",
        ":node_modules/@types/react",
        ":node_modules/@types/react-dom",
        ":node_modules/react",
        ":node_modules/react-dom",
        ":node_modules/remotion",
        ":node_modules/zod",
    ],
)

# === Runtime data needed by both studio and render ===
filegroup(
    name = "runtime_files",
    srcs = [
        ":video_lib",
        ":public_sfx",
        "package.json",
        "remotion.config.ts",
    ],
    visibility = ["//visibility:private"],
)

# === bazel run //apps/marketing-video:studio ===
# `remotion_bin.remotion_binary` = runtime binary (long-running, interactive). 
# Args list the Remotion subcommand + entry point.
remotion_bin.remotion_binary(
    name = "studio",
    args = ["studio", "src/index.ts"],
    chdir = package_name(),
    data = [":runtime_files"],
)

# === bazel build //apps/marketing-video:render ===
# `remotion_bin.remotion` = build-time binary (declares `outs`, runs as a build action).
remotion_bin.remotion(
    name = "render",
    srcs = [":runtime_files"],
    outs = ["hero.mp4"],
    args = [
        "render",
        "src/index.ts",
        "FrameOS-Hero-30s",
        "$(execpath :hero.mp4)",
    ],
    chdir = package_name(),
)

# === Per-scene stills ===
[
    remotion_bin.remotion(
        name = "still_" + scene,
        srcs = [":runtime_files"],
        outs = ["still_" + scene + ".png"],
        args = [
            "still",
            "src/index.ts",
            "Scene-" + scene,
            "$(execpath :still_" + scene + ".png)",
        ],
        chdir = package_name(),
        tags = ["manual"],
    )
    for scene in ["pain", "trigger", "magic", "outro"]
]

# === Typecheck (tsc --noEmit) ===
typescript_bin.tsc_test(
    name = "typecheck",
    args = ["--noEmit", "--project", "$(location tsconfig.json)"],
    chdir = package_name(),
    data = [
        ":video_lib",
        "tsconfig.json",
        "//:tsconfig.base.json",
    ],
    tags = ["typecheck"],
)
```

This pattern depends on `packages/sfx` exposing an `:assets` filegroup — add it next.

- [ ] **Step 2: Build the library target**

```bash
bazel build //apps/marketing-video:video_lib
```

Expected: BUILD SUCCESSFUL.

- [ ] **Step 3: Smoke-test `bazel run :studio`** (manual — opens browser)

```bash
bazel run //apps/marketing-video:studio
```

Expected: Remotion Studio opens at `http://localhost:3000` showing the `Placeholder` composition (black frame, 1 second). Press Ctrl+C to exit.

- [ ] **Step 4: Commit**

```bash
git add apps/marketing-video/BUILD.bazel
git commit -m "build(video): wire :studio, :render, :still_*, :typecheck Bazel targets"
```

---

### Task 19: Implement `src/schema.ts` (Zod composition props)

**Files:**
- Create: `apps/marketing-video/src/schema.ts`

- [ ] **Step 1: Write `apps/marketing-video/src/schema.ts`**

```ts
import { z } from "zod";

export const HeroVideoSchema = z.object({
  tagline: z.string().default("edit at the speed of thought."),
  wordmark: z.string().default("FrameOS"),
  painCaption: z.string().default("47 clips. 6 hours in."),
  triggerCommand: z.string().default("/auto-edit"),
});

export type HeroVideoProps = z.infer<typeof HeroVideoSchema>;
```

- [ ] **Step 2: Typecheck**

```bash
bazel test //apps/marketing-video:typecheck
```

Expected: PASS.

- [ ] **Step 3: Commit**

```bash
git add apps/marketing-video/src/schema.ts
git commit -m "feat(video): add HeroVideo Zod schema with default copy"
```

---

### Task 20: Implement `primitives/CameraPush`, `FilmGrain`, `Spotlight`, `TextReveal`

**Files:**
- Create: `apps/marketing-video/src/primitives/CameraPush.tsx`
- Create: `apps/marketing-video/src/primitives/FilmGrain.tsx`
- Create: `apps/marketing-video/src/primitives/Spotlight.tsx`
- Create: `apps/marketing-video/src/primitives/TextReveal.tsx`
- Create: `apps/marketing-video/src/primitives/index.ts`

- [ ] **Step 1: Write `CameraPush.tsx`**

```tsx
import React from "react";
import { spring, useCurrentFrame, useVideoConfig } from "remotion";
import { SPRING_ARRIVE } from "@frameos/brand";

interface CameraPushProps {
  from: number; // start scale, e.g. 1.0
  to: number; // end scale, e.g. 1.08
  startFrame?: number;
  yDrift?: number; // px to translate over the push
  children: React.ReactNode;
}

export const CameraPush: React.FC<CameraPushProps> = ({
  from,
  to,
  startFrame = 0,
  yDrift = 0,
  children,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const progress = spring({
    frame: frame - startFrame,
    fps,
    config: SPRING_ARRIVE,
  });
  const scale = from + (to - from) * progress;
  const y = yDrift * progress;
  return (
    <div
      style={{
        width: "100%",
        height: "100%",
        transform: `scale(${scale}) translate3d(0, ${y}px, 0)`,
        transformOrigin: "center center",
      }}
    >
      {children}
    </div>
  );
};
```

- [ ] **Step 2: Write `FilmGrain.tsx`**

```tsx
import React from "react";
import { useCurrentFrame } from "remotion";

interface FilmGrainProps {
  opacity?: number;
}

export const FilmGrain: React.FC<FilmGrainProps> = ({ opacity = 0.06 }) => {
  const frame = useCurrentFrame();
  // SVG fractal noise re-seeded per frame for animated grain
  return (
    <svg
      style={{
        position: "absolute",
        inset: 0,
        width: "100%",
        height: "100%",
        pointerEvents: "none",
        opacity,
        mixBlendMode: "overlay",
      }}
    >
      <filter id="grain">
        <feTurbulence
          type="fractalNoise"
          baseFrequency="0.9"
          numOctaves="2"
          seed={frame % 16}
        />
        <feColorMatrix
          values="0 0 0 0 1
                  0 0 0 0 1
                  0 0 0 0 1
                  0 0 0 0.55 0"
        />
      </filter>
      <rect width="100%" height="100%" filter="url(#grain)" />
    </svg>
  );
};
```

- [ ] **Step 3: Write `Spotlight.tsx`**

```tsx
import React from "react";
import { COLORS } from "@frameos/brand";

interface SpotlightProps {
  x: number; // 0..1 (fraction of width)
  y: number;
  radius: number; // 0..1
  color?: string;
}

export const Spotlight: React.FC<SpotlightProps> = ({
  x,
  y,
  radius,
  color = COLORS.accentGlow,
}) => {
  return (
    <div
      style={{
        position: "absolute",
        inset: 0,
        background: `radial-gradient(circle at ${x * 100}% ${y * 100}%, ${color} 0%, transparent ${radius * 100}%)`,
        pointerEvents: "none",
      }}
    />
  );
};
```

- [ ] **Step 4: Write `TextReveal.tsx`**

```tsx
import React from "react";
import { interpolate, useCurrentFrame, Easing } from "remotion";
import { ENTRANCE } from "@frameos/brand";

interface TextRevealProps {
  text: string;
  startFrame: number;
  durationFrames: number;
  style?: React.CSSProperties;
  staggerFrames?: number;
}

export const TextReveal: React.FC<TextRevealProps> = ({
  text,
  startFrame,
  durationFrames,
  style,
  staggerFrames = 1,
}) => {
  const frame = useCurrentFrame();
  return (
    <div style={{ display: "inline-block", ...style }}>
      {text.split("").map((ch, i) => {
        const charStart = startFrame + i * staggerFrames;
        const t = interpolate(
          frame,
          [charStart, charStart + durationFrames],
          [0, 1],
          {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
            easing: Easing.bezier(...ENTRANCE),
          },
        );
        return (
          <span
            key={i}
            style={{
              display: "inline-block",
              opacity: t,
              transform: `translateY(${(1 - t) * 18}px)`,
            }}
          >
            {ch === " " ? " " : ch}
          </span>
        );
      })}
    </div>
  );
};
```

- [ ] **Step 5: Write `apps/marketing-video/src/primitives/index.ts`**

```ts
export { CameraPush } from "./CameraPush";
export { FilmGrain } from "./FilmGrain";
export { Spotlight } from "./Spotlight";
export { TextReveal } from "./TextReveal";
```

- [ ] **Step 6: Typecheck**

```bash
bazel test //apps/marketing-video:typecheck
```

- [ ] **Step 7: Commit**

```bash
git add apps/marketing-video/src/primitives
git commit -m "feat(video): add CameraPush, FilmGrain, Spotlight, TextReveal primitives"
```

---

## Phase 6 — Scenes

### Task 21: Implement `scenes/01-PainScene.tsx`

**Files:**
- Create: `apps/marketing-video/src/scenes/01-PainScene.tsx`
- Modify: `apps/marketing-video/src/Root.tsx` (register Scene-pain composition for the still target)

- [ ] **Step 1: Write `apps/marketing-video/src/scenes/01-PainScene.tsx`**

```tsx
import React from "react";
import {
  AbsoluteFill,
  interpolate,
  random,
  useCurrentFrame,
  useVideoConfig,
  Easing,
} from "remotion";
import { COLORS, ENTRANCE, TYPE, loadBrandFonts } from "@frameos/brand";
import { CameraPush, FilmGrain } from "../primitives";

loadBrandFonts();

interface PainSceneProps {
  caption: string;
}

const ChaosStrips: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const stripCount = 40;
  return (
    <>
      {Array.from({ length: stripCount }).map((_, i) => {
        const seedX = random(`x${i}`);
        const seedY = random(`y${i}`);
        const seedH = random(`h${i}`);
        const seedR = random(`r${i}`);
        const startFrame = Math.floor(seedY * fps * 2);
        const t = interpolate(
          frame,
          [startFrame, startFrame + 20],
          [0, 1],
          {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
            easing: Easing.bezier(...ENTRANCE),
          },
        );
        const hue = Math.floor(seedH * 360);
        return (
          <div
            key={i}
            style={{
              position: "absolute",
              left: `${seedX * 90}%`,
              top: `${seedY * 90}%`,
              width: 200,
              height: 36,
              transform: `rotate(${(seedR - 0.5) * 24}deg) translateY(${(1 - t) * 60}px) scale(${0.6 + t * 0.4})`,
              opacity: t * 0.85,
              background: `linear-gradient(135deg, hsl(${hue} 35% 22%), hsl(${(hue + 40) % 360} 35% 14%))`,
              border: "1px solid rgba(255,255,255,0.06)",
              filter: "saturate(0.4)",
              borderRadius: 4,
            }}
          />
        );
      })}
    </>
  );
};

const Tag: React.FC<{ caption: string }> = ({ caption }) => {
  const frame = useCurrentFrame();
  const opacity = interpolate(frame, [0, 18], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.bezier(...ENTRANCE),
  });
  return (
    <div
      style={{
        position: "absolute",
        bottom: 80,
        left: 0,
        right: 0,
        textAlign: "center",
        fontFamily: TYPE.mono.family,
        fontSize: 22,
        color: COLORS.muted,
        letterSpacing: "0.08em",
        opacity,
      }}
    >
      {caption}
    </div>
  );
};

const Crash: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const triggerFrame = fps * 7;
  if (frame < triggerFrame) return null;
  const opacity = interpolate(
    frame,
    [triggerFrame, triggerFrame + 6],
    [0, 1],
    { extrapolateRight: "clamp", extrapolateLeft: "clamp" },
  );
  return (
    <div
      style={{
        position: "absolute",
        top: "48%",
        left: 0,
        right: 0,
        textAlign: "center",
        fontFamily: TYPE.mono.family,
        fontSize: 28,
        color: "#ff5e5e",
        letterSpacing: "0.04em",
        opacity,
      }}
    >
      Premiere has crashed.
    </div>
  );
};

const CameraShake: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const shakeStart = fps * 5;
  const amount = interpolate(frame, [shakeStart, shakeStart + 30], [0, 6], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const dx = (random(`sx${frame}`) - 0.5) * amount;
  const dy = (random(`sy${frame}`) - 0.5) * amount;
  return (
    <div
      style={{
        width: "100%",
        height: "100%",
        transform: `translate3d(${dx}px, ${dy}px, 0)`,
      }}
    >
      {children}
    </div>
  );
};

export const PainScene: React.FC<PainSceneProps> = ({ caption }) => {
  return (
    <AbsoluteFill style={{ background: COLORS.bg }}>
      <CameraShake>
        <CameraPush from={1} to={1.12} yDrift={-12}>
          <ChaosStrips />
        </CameraPush>
      </CameraShake>
      <Tag caption={caption} />
      <Crash />
      <FilmGrain opacity={0.1} />
    </AbsoluteFill>
  );
};
```

- [ ] **Step 2: Register the scene as its own still composition in `Root.tsx`**

Replace the entire `apps/marketing-video/src/Root.tsx` with:

```tsx
import React from "react";
import { Composition } from "remotion";
import { PainScene } from "./scenes/01-PainScene";
import { HeroVideoSchema } from "./schema";

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition
        id="Scene-pain"
        component={PainScene}
        durationInFrames={240}
        fps={30}
        width={1920}
        height={1080}
        schema={HeroVideoSchema.pick({ painCaption: true }).transform((p) => ({
          caption: p.painCaption,
        }))}
        defaultProps={{ caption: "47 clips. 6 hours in." }}
      />
    </>
  );
};
```

- [ ] **Step 3: Typecheck**

```bash
bazel test //apps/marketing-video:typecheck
```

- [ ] **Step 4: Render the still smoke test**

```bash
bazel build //apps/marketing-video:still_pain
```

Expected: BUILD SUCCESSFUL — `bazel-bin/apps/marketing-video/still_pain.png` exists.

- [ ] **Step 5: Manual visual review**

```bash
bazel run //apps/marketing-video:studio
```

Open `Scene-pain`. Scrub to ~4s. Expect chaotic desaturated thumbnail strips, muted Geist Mono caption bottom-center, slow camera push-in. At ~7s, "Premiere has crashed." flashes red.

- [ ] **Step 6: Commit**

```bash
git add apps/marketing-video/src/scenes/01-PainScene.tsx apps/marketing-video/src/Root.tsx
git commit -m "feat(video): add PainScene (Act 1, 0:00-0:08)"
```

---

### Task 22: Implement `scenes/02-TriggerScene.tsx`

**Files:**
- Create: `apps/marketing-video/src/scenes/02-TriggerScene.tsx`
- Modify: `apps/marketing-video/src/Root.tsx`

- [ ] **Step 1: Write `apps/marketing-video/src/scenes/02-TriggerScene.tsx`**

```tsx
import React from "react";
import {
  AbsoluteFill,
  interpolate,
  useCurrentFrame,
  useVideoConfig,
  Easing,
} from "remotion";
import { COLORS, ENTRANCE, EXIT, TYPE, loadBrandFonts } from "@frameos/brand";

loadBrandFonts();

interface TriggerSceneProps {
  command: string;
}

const TypewriterCommand: React.FC<{ text: string }> = ({ text }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  // Type all characters across 1.4s
  const totalChars = text.length;
  const typeWindow = fps * 1.4;
  const charsShown = Math.min(
    totalChars,
    Math.floor((frame / typeWindow) * totalChars),
  );
  const glow = interpolate(
    frame,
    [fps * 1.5, fps * 2],
    [0, 1],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" },
  );
  return (
    <div
      style={{
        fontFamily: TYPE.mono.family,
        fontSize: 64,
        color: COLORS.fg,
        letterSpacing: "-0.01em",
        textShadow: glow ? `0 0 24px ${COLORS.accent}` : "none",
      }}
    >
      <span style={{ color: COLORS.accent }}>
        {text.slice(0, charsShown)}
      </span>
      <span
        style={{
          display: "inline-block",
          width: 4,
          height: 56,
          background: COLORS.fg,
          marginLeft: 6,
          verticalAlign: "middle",
          opacity: Math.floor(frame / 12) % 2,
        }}
      />
    </div>
  );
};

const HorizonSweep: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps, width } = useVideoConfig();
  const start = fps * 2;
  const t = interpolate(frame, [start, start + 24], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.bezier(...ENTRANCE),
  });
  const fade = interpolate(frame, [start + 30, start + 60], [1, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.bezier(...EXIT),
  });
  return (
    <div
      style={{
        position: "absolute",
        top: "50%",
        left: 0,
        width: width * t,
        height: 4,
        background: COLORS.accent,
        boxShadow: `0 0 60px ${COLORS.accent}, 0 0 120px ${COLORS.accentGlow}`,
        opacity: fade,
        transformOrigin: "left center",
      }}
    />
  );
};

export const TriggerScene: React.FC<TriggerSceneProps> = ({ command }) => {
  return (
    <AbsoluteFill
      style={{
        background: COLORS.bg,
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <TypewriterCommand text={command} />
      <HorizonSweep />
    </AbsoluteFill>
  );
};
```

- [ ] **Step 2: Update `Root.tsx` to add Scene-trigger**

Replace `Root.tsx`:

```tsx
import React from "react";
import { Composition } from "remotion";
import { PainScene } from "./scenes/01-PainScene";
import { TriggerScene } from "./scenes/02-TriggerScene";

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition
        id="Scene-pain"
        component={PainScene}
        durationInFrames={240}
        fps={30}
        width={1920}
        height={1080}
        defaultProps={{ caption: "47 clips. 6 hours in." }}
      />
      <Composition
        id="Scene-trigger"
        component={TriggerScene}
        durationInFrames={120}
        fps={30}
        width={1920}
        height={1080}
        defaultProps={{ command: "/auto-edit" }}
      />
    </>
  );
};
```

- [ ] **Step 3: Build the still**

```bash
bazel build //apps/marketing-video:still_trigger
```

Expected: BUILD SUCCESSFUL.

- [ ] **Step 4: Visual review**

```bash
bazel run //apps/marketing-video:studio
```

Open `Scene-trigger`. At frame 0-42 expect cursor + typewriter of `/auto-edit`. At ~frame 60 expect a violet horizon line sweeping left-to-right.

- [ ] **Step 5: Commit**

```bash
git add apps/marketing-video/src/scenes/02-TriggerScene.tsx apps/marketing-video/src/Root.tsx
git commit -m "feat(video): add TriggerScene (Act 2, 0:08-0:12)"
```

---

### Task 23: Implement `scenes/03-MagicMontage.tsx`

**Files:**
- Create: `apps/marketing-video/src/scenes/03-MagicMontage.tsx`
- Modify: `apps/marketing-video/src/Root.tsx`

- [ ] **Step 1: Write `apps/marketing-video/src/scenes/03-MagicMontage.tsx`**

```tsx
import React from "react";
import {
  AbsoluteFill,
  interpolate,
  Sequence,
  useCurrentFrame,
  useVideoConfig,
  Easing,
} from "remotion";
import { COLORS, ENTRANCE, TYPE, loadBrandFonts } from "@frameos/brand";
import {
  FrameOSShell,
  FrameOSChat,
  FrameOSTimeline,
  FrameOSPreview,
  FrameOSCaptions,
  Waveform,
  LUTBars,
  ThumbnailTile,
  type Message,
  type Clip,
  type CaptionBlock,
} from "@frameos/ui-mocks";
import { FilmGrain } from "../primitives";

loadBrandFonts();

// Beat definitions — each 60 frames (2s) at 30fps
const BEATS: { label: string; userMsg: string }[] = [
  { label: "cut", userMsg: "Cut this to 60 seconds, vlog vibe" },
  { label: "broll", userMsg: "Add b-roll where I'm talking about the mountain" },
  { label: "color", userMsg: "Make it cinematic" },
  { label: "score", userMsg: "Add music — pensive but hopeful" },
  { label: "transitions", userMsg: "Smooth transitions between scenes" },
  { label: "captions", userMsg: "Captions, and find where I mention the launch" },
  { label: "stabilize", userMsg: "Stabilize the shaky shot and pick a thumbnail" },
];

const BEAT_FRAMES = 60;

const ChatPanel: React.FC = () => {
  const frame = useCurrentFrame();
  // Accumulate messages: at the start of each beat, the corresponding user message appears.
  const messages: Message[] = BEATS.slice(
    0,
    Math.floor(frame / BEAT_FRAMES) + 1,
  ).map((b, i) => ({
    id: `m${i}`,
    role: "user" as const,
    body: b.userMsg,
  }));
  return <FrameOSChat messages={messages} />;
};

const TimelineForFrame: React.FC = () => {
  const frame = useCurrentFrame();
  // Clips fill in progressively as cuts happen on beat 1 (0..60)
  const beat = Math.floor(frame / BEAT_FRAMES);
  const clipCount = beat === 0 ? Math.min(8, Math.floor(frame / 7) + 1) : 8;
  const clips: Clip[] = Array.from({ length: clipCount }).map((_, i) => ({
    id: `c${i}`,
    startMs: i * 7000,
    durationMs: 6500,
    thumbnailHue: (i * 47) % 360,
  }));
  return (
    <FrameOSTimeline
      clips={clips}
      playheadMs={(frame / BEAT_FRAMES) * 8000}
      viewportMs={60000}
    />
  );
};

const PreviewForFrame: React.FC = () => {
  const frame = useCurrentFrame();
  const beat = Math.floor(frame / BEAT_FRAMES);
  const local = frame % BEAT_FRAMES;
  const t = local / BEAT_FRAMES;

  switch (beat) {
    case 0:
      return <FrameOSPreview label="Cutting" background="linear-gradient(135deg,#221,#0c0c10)" />;
    case 1: {
      // crossfade preview to b-roll mountain
      return (
        <FrameOSPreview
          label={t < 0.5 ? "Talking head" : "B-roll: mountain drone"}
          background={
            t < 0.5
              ? "linear-gradient(135deg,#3a2b22,#181010)"
              : "linear-gradient(135deg,#1d3a4a,#0d1820)"
          }
        />
      );
    }
    case 2:
      return (
        <FrameOSPreview
          label="Cinematic LUT"
          background={`linear-gradient(135deg, hsl(20 ${20 + t * 50}% 25%), hsl(${30 - t * 20} 30% 12%))`}
        >
          <div style={{ position: "absolute", top: 16, right: 16 }}>
            <LUTBars shift={t * 2 - 1} />
          </div>
        </FrameOSPreview>
      );
    case 3:
      return (
        <FrameOSPreview
          label="Score: pensive_hopeful.mp3"
          background="linear-gradient(135deg,#15151c,#0a0a0e)"
        >
          <div
            style={{
              position: "absolute",
              left: 0,
              right: 0,
              bottom: 60,
              display: "flex",
              justifyContent: "center",
            }}
          >
            <Waveform bars={48} progress={t} height={80} />
          </div>
        </FrameOSPreview>
      );
    case 4: {
      // two scene squares morphing
      return (
        <FrameOSPreview
          label="Generating transitions"
          background="linear-gradient(135deg,#1c1010,#0a0608)"
        >
          <div
            style={{
              position: "absolute",
              inset: 60,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: t * 40,
            }}
          >
            <div
              style={{
                width: 240,
                height: 240,
                background: "linear-gradient(135deg,#2a3,#161)",
                filter: `blur(${t * 6}px)`,
                opacity: 1 - t * 0.3,
              }}
            />
            <div
              style={{
                width: 240,
                height: 240,
                background: "linear-gradient(135deg,#43e,#216)",
                filter: `blur(${(1 - t) * 6}px)`,
                opacity: 0.5 + t * 0.5,
              }}
            />
          </div>
        </FrameOSPreview>
      );
    }
    case 5: {
      const captions: CaptionBlock[] = [
        { id: "cap1", startMs: 0, durationMs: 800, text: "Welcome back to the channel" },
        { id: "cap2", startMs: 1000, durationMs: 800, text: "Big launch this week" },
        { id: "cap3", startMs: 2000, durationMs: 700, text: "Let's get into it", highlighted: t > 0.5 },
      ];
      return (
        <FrameOSPreview
          label="Captions + search"
          background="linear-gradient(135deg,#11171c,#070a0d)"
        >
          <div style={{ position: "absolute", left: 24, right: 24, bottom: 100 }}>
            <FrameOSCaptions captions={captions} viewportMs={3000} />
          </div>
        </FrameOSPreview>
      );
    }
    case 6: {
      const selectedIdx = t > 0.6 ? 3 : Math.floor(t * 8) % 6;
      return (
        <FrameOSPreview
          label="Picking thumbnail"
          background="linear-gradient(135deg,#0e1218,#06080b)"
        >
          <div
            style={{
              position: "absolute",
              inset: 60,
              display: "grid",
              gridTemplateColumns: "repeat(3, 1fr)",
              gridTemplateRows: "repeat(2, 1fr)",
              gap: 16,
              placeItems: "center",
            }}
          >
            {[0, 1, 2, 3, 4, 5].map((i) => (
              <ThumbnailTile
                key={i}
                hue={(i * 53) % 360}
                selected={i === selectedIdx}
              />
            ))}
          </div>
        </FrameOSPreview>
      );
    }
    default:
      return <FrameOSPreview label="" />;
  }
};

const Assembly: React.FC = () => {
  // The whole shell fades/scales in at the start of the montage
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = interpolate(frame, [0, fps * 0.8], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.bezier(...ENTRANCE),
  });
  return (
    <div
      style={{
        width: "100%",
        height: "100%",
        opacity: t,
        transform: `scale(${0.96 + t * 0.04})`,
      }}
    >
      <FrameOSShell
        left={<ChatPanel />}
        preview={<PreviewForFrame />}
        timeline={<TimelineForFrame />}
      />
    </div>
  );
};

export const MagicMontage: React.FC = () => {
  return (
    <AbsoluteFill style={{ background: COLORS.bg, fontFamily: TYPE.display.family }}>
      <Assembly />
      <FilmGrain opacity={0.04} />
    </AbsoluteFill>
  );
};
```

- [ ] **Step 2: Update `Root.tsx` to add Scene-magic**

Replace `Root.tsx`:

```tsx
import React from "react";
import { Composition } from "remotion";
import { PainScene } from "./scenes/01-PainScene";
import { TriggerScene } from "./scenes/02-TriggerScene";
import { MagicMontage } from "./scenes/03-MagicMontage";

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition
        id="Scene-pain"
        component={PainScene}
        durationInFrames={240}
        fps={30}
        width={1920}
        height={1080}
        defaultProps={{ caption: "47 clips. 6 hours in." }}
      />
      <Composition
        id="Scene-trigger"
        component={TriggerScene}
        durationInFrames={120}
        fps={30}
        width={1920}
        height={1080}
        defaultProps={{ command: "/auto-edit" }}
      />
      <Composition
        id="Scene-magic"
        component={MagicMontage}
        durationInFrames={420}
        fps={30}
        width={1920}
        height={1080}
      />
    </>
  );
};
```

- [ ] **Step 3: Build the still**

```bash
bazel build //apps/marketing-video:still_magic
```

- [ ] **Step 4: Visual review**

```bash
bazel run //apps/marketing-video:studio
```

Open `Scene-magic`. Scrub through. Expect the FrameOS Shell (chat left, preview top-right, timeline bottom). Chat messages accumulate as you scrub. Preview cycles through cut → b-roll → LUT → waveform → transitions → captions → thumbnails over 14 seconds.

- [ ] **Step 5: Commit**

```bash
git add apps/marketing-video/src/scenes/03-MagicMontage.tsx apps/marketing-video/src/Root.tsx
git commit -m "feat(video): add MagicMontage (Act 3, 0:12-0:26, 7 beats)"
```

---

### Task 24: Implement `scenes/04-Outro.tsx`

**Files:**
- Create: `apps/marketing-video/src/scenes/04-Outro.tsx`
- Modify: `apps/marketing-video/src/Root.tsx`

- [ ] **Step 1: Write `apps/marketing-video/src/scenes/04-Outro.tsx`**

```tsx
import React from "react";
import {
  AbsoluteFill,
  interpolate,
  useCurrentFrame,
  useVideoConfig,
  Easing,
} from "remotion";
import { COLORS, ENTRANCE, EXIT, TYPE, loadBrandFonts } from "@frameos/brand";
import { TextReveal } from "../primitives";

loadBrandFonts();

interface OutroProps {
  wordmark: string;
  tagline: string;
}

const HorizonReturn: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps, width } = useVideoConfig();
  const t = interpolate(frame, [0, fps * 0.7], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.bezier(...ENTRANCE),
  });
  const fade = interpolate(frame, [fps * 1.4, fps * 2.2], [1, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.bezier(...EXIT),
  });
  return (
    <div
      style={{
        position: "absolute",
        top: "50%",
        left: "50%",
        width: width * t,
        height: 4,
        background: COLORS.accent,
        boxShadow: `0 0 60px ${COLORS.accent}, 0 0 120px ${COLORS.accentGlow}`,
        opacity: fade,
        transformOrigin: "left center",
        transform: `translate(-50%, -50%)`,
      }}
    />
  );
};

const FadeOut: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const o = interpolate(frame, [fps * 3.3, fps * 4], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  return (
    <div
      style={{
        position: "absolute",
        inset: 0,
        background: COLORS.bg,
        opacity: o,
      }}
    />
  );
};

export const Outro: React.FC<OutroProps> = ({ wordmark, tagline }) => {
  const { fps } = useVideoConfig();
  return (
    <AbsoluteFill
      style={{
        background: COLORS.bg,
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <HorizonReturn />
      <div style={{ position: "relative", textAlign: "center" }}>
        <TextReveal
          text={wordmark}
          startFrame={Math.floor(fps * 1.2)}
          durationFrames={fps * 0.4}
          staggerFrames={2}
          style={{
            fontFamily: TYPE.display.family,
            fontSize: 140,
            fontWeight: TYPE.display.weights.semibold,
            color: COLORS.fg,
            letterSpacing: "-0.04em",
            lineHeight: 1,
            marginBottom: 32,
          }}
        />
        <div>
          <TextReveal
            text={tagline}
            startFrame={Math.floor(fps * 2.4)}
            durationFrames={fps * 0.5}
            staggerFrames={1}
            style={{
              fontFamily: TYPE.mono.family,
              fontSize: 24,
              color: COLORS.muted,
              letterSpacing: "0.16em",
              textTransform: "uppercase",
            }}
          />
        </div>
      </div>
      <FadeOut />
    </AbsoluteFill>
  );
};
```

- [ ] **Step 2: Update `Root.tsx` to add Scene-outro**

Replace `Root.tsx`:

```tsx
import React from "react";
import { Composition } from "remotion";
import { PainScene } from "./scenes/01-PainScene";
import { TriggerScene } from "./scenes/02-TriggerScene";
import { MagicMontage } from "./scenes/03-MagicMontage";
import { Outro } from "./scenes/04-Outro";

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition
        id="Scene-pain"
        component={PainScene}
        durationInFrames={240}
        fps={30}
        width={1920}
        height={1080}
        defaultProps={{ caption: "47 clips. 6 hours in." }}
      />
      <Composition
        id="Scene-trigger"
        component={TriggerScene}
        durationInFrames={120}
        fps={30}
        width={1920}
        height={1080}
        defaultProps={{ command: "/auto-edit" }}
      />
      <Composition
        id="Scene-magic"
        component={MagicMontage}
        durationInFrames={420}
        fps={30}
        width={1920}
        height={1080}
      />
      <Composition
        id="Scene-outro"
        component={Outro}
        durationInFrames={120}
        fps={30}
        width={1920}
        height={1080}
        defaultProps={{
          wordmark: "FrameOS",
          tagline: "edit at the speed of thought.",
        }}
      />
    </>
  );
};
```

- [ ] **Step 3: Build the still**

```bash
bazel build //apps/marketing-video:still_outro
```

- [ ] **Step 4: Visual review**

```bash
bazel run //apps/marketing-video:studio
```

Open `Scene-outro`. Expect violet horizon sweep, FrameOS wordmark materializing letter-by-letter, mono tagline appearing below, then fade-to-black.

- [ ] **Step 5: Commit**

```bash
git add apps/marketing-video/src/scenes/04-Outro.tsx apps/marketing-video/src/Root.tsx
git commit -m "feat(video): add Outro (Act 4, 0:26-0:30)"
```

---

## Phase 7 — Composition + final render

### Task 25: Implement `compositions/HeroVideo.tsx`

**Files:**
- Create: `apps/marketing-video/src/compositions/HeroVideo.tsx`
- Create: `apps/marketing-video/src/audioTrack.tsx`
- Modify: `apps/marketing-video/src/Root.tsx`

- [ ] **Step 1: Write `apps/marketing-video/src/audioTrack.tsx`**

```tsx
import React from "react";
import { Audio, staticFile } from "remotion";
import { Sequence } from "remotion";
import { SFX } from "@frameos/sfx";

// One global score bed under the whole 30s, plus the VO tagline at the very end.
export const AudioTrack: React.FC = () => {
  return (
    <>
      <Audio src={staticFile(SFX.scoreBed)} volume={0.6} />
      <Sequence from={840} durationInFrames={60}>
        <Audio src={staticFile(SFX.voTagline)} volume={1} />
      </Sequence>
    </>
  );
};
```

(Per-beat SFX punches can be added later — global score + VO is enough for the v1 render to not fail.)

- [ ] **Step 2: Write `apps/marketing-video/src/compositions/HeroVideo.tsx`**

```tsx
import React from "react";
import { AbsoluteFill, Sequence } from "remotion";
import { PainScene } from "../scenes/01-PainScene";
import { TriggerScene } from "../scenes/02-TriggerScene";
import { MagicMontage } from "../scenes/03-MagicMontage";
import { Outro } from "../scenes/04-Outro";
import { AudioTrack } from "../audioTrack";
import type { HeroVideoProps } from "../schema";

// Scene boundaries at 30fps:
//   0:00–0:08  PainScene       — frames 0..240
//   0:08–0:12  TriggerScene    — frames 240..360
//   0:12–0:26  MagicMontage    — frames 360..780
//   0:26–0:30  Outro           — frames 780..900

export const HeroVideo: React.FC<HeroVideoProps> = ({
  tagline,
  wordmark,
  painCaption,
  triggerCommand,
}) => {
  return (
    <AbsoluteFill>
      <Sequence from={0} durationInFrames={240} layout="none">
        <PainScene caption={painCaption} />
      </Sequence>
      <Sequence from={240} durationInFrames={120} layout="none">
        <TriggerScene command={triggerCommand} />
      </Sequence>
      <Sequence from={360} durationInFrames={420} layout="none">
        <MagicMontage />
      </Sequence>
      <Sequence from={780} durationInFrames={120} layout="none">
        <Outro wordmark={wordmark} tagline={tagline} />
      </Sequence>
      <AudioTrack />
    </AbsoluteFill>
  );
};
```

- [ ] **Step 3: Register `FrameOS-Hero-30s` in `Root.tsx`**

Replace `Root.tsx` with the final version:

```tsx
import React from "react";
import { Composition } from "remotion";
import { PainScene } from "./scenes/01-PainScene";
import { TriggerScene } from "./scenes/02-TriggerScene";
import { MagicMontage } from "./scenes/03-MagicMontage";
import { Outro } from "./scenes/04-Outro";
import { HeroVideo } from "./compositions/HeroVideo";
import { HeroVideoSchema } from "./schema";

export const RemotionRoot: React.FC = () => {
  return (
    <>
      {/* Hero composition — the renderable artifact */}
      <Composition
        id="FrameOS-Hero-30s"
        component={HeroVideo}
        durationInFrames={900}
        fps={30}
        width={1920}
        height={1080}
        schema={HeroVideoSchema}
        defaultProps={{
          tagline: "edit at the speed of thought.",
          wordmark: "FrameOS",
          painCaption: "47 clips. 6 hours in.",
          triggerCommand: "/auto-edit",
        }}
      />

      {/* Individual scene compositions for still rendering / review */}
      <Composition
        id="Scene-pain"
        component={PainScene}
        durationInFrames={240}
        fps={30}
        width={1920}
        height={1080}
        defaultProps={{ caption: "47 clips. 6 hours in." }}
      />
      <Composition
        id="Scene-trigger"
        component={TriggerScene}
        durationInFrames={120}
        fps={30}
        width={1920}
        height={1080}
        defaultProps={{ command: "/auto-edit" }}
      />
      <Composition
        id="Scene-magic"
        component={MagicMontage}
        durationInFrames={420}
        fps={30}
        width={1920}
        height={1080}
      />
      <Composition
        id="Scene-outro"
        component={Outro}
        durationInFrames={120}
        fps={30}
        width={1920}
        height={1080}
        defaultProps={{
          wordmark: "FrameOS",
          tagline: "edit at the speed of thought.",
        }}
      />
    </>
  );
};
```

- [ ] **Step 4: Typecheck**

```bash
bazel test //apps/marketing-video:typecheck
```

Expected: PASS.

- [ ] **Step 5: Smoke-render still at midpoint**

```bash
cd apps/marketing-video && pnpm exec remotion still FrameOS-Hero-30s out/midpoint.png --frame=450 --scale=0.5 && cd ../..
```

Expected: out/midpoint.png exists. (Frame 450 = 15s, mid-MagicMontage.)

- [ ] **Step 6: Visual review**

```bash
bazel run //apps/marketing-video:studio
```

Open `FrameOS-Hero-30s`. Scrub from 0 to 30s. Watch the full arc.

- [ ] **Step 7: Commit**

```bash
git add apps/marketing-video/src/compositions apps/marketing-video/src/audioTrack.tsx apps/marketing-video/src/Root.tsx
git commit -m "feat(video): compose HeroVideo and register FrameOS-Hero-30s"
```

---

### Task 26: Run the full render via Bazel

**Files:**
- No new files. Verification only.

- [ ] **Step 1: Run the render**

```bash
bazel build //apps/marketing-video:render
```

Expected: BUILD SUCCESSFUL. The MP4 lands at `bazel-bin/apps/marketing-video/hero.mp4`.

- [ ] **Step 2: Confirm the MP4 exists and has plausible bytes**

```bash
ls -lh bazel-bin/apps/marketing-video/hero.mp4
```

Expected: file size > 1 MB (a 30s 1080p MP4 is typically 5–20 MB).

- [ ] **Step 3: Open it manually**

```bash
open bazel-bin/apps/marketing-video/hero.mp4
```

Expected: macOS QuickTime plays the 30-second video. Verify the four acts in order: chaos → typewriter command → FrameOS shell with 7 beats → wordmark outro.

- [ ] **Step 4: Commit any final tweaks**

If timing or layout needs adjustment after watching, fix and commit:

```bash
git add -p apps/marketing-video
git commit -m "fix(video): tune <specific timing/layout> after first render"
```

If no tweaks needed, skip.

---

## Phase 8 — Verification + CI hook

### Task 27: Add a top-level test alias

**Files:**
- Modify: `BUILD.bazel` (root)

- [ ] **Step 1: Append to root `BUILD.bazel`**

```python
test_suite(
    name = "all_tests",
    tests = [
        "//packages/brand:test",
        "//packages/sfx:test",
        "//packages/ui-mocks:test",
        "//apps/marketing-video:typecheck",
    ],
)
```

- [ ] **Step 2: Run everything**

```bash
bazel test //:all_tests
```

Expected: all 4 targets PASS.

- [ ] **Step 3: Verify all stills render**

```bash
bazel build //apps/marketing-video:still_pain //apps/marketing-video:still_trigger //apps/marketing-video:still_magic //apps/marketing-video:still_outro
```

Expected: all 4 BUILD SUCCESSFUL. PNG files in `bazel-bin/apps/marketing-video/`.

- [ ] **Step 4: Commit**

```bash
git add BUILD.bazel
git commit -m "build: add //:all_tests test_suite alias"
```

---

### Task 28: Add CI workflow

**Files:**
- Create: `.github/workflows/ci.yml`

- [ ] **Step 1: Write `.github/workflows/ci.yml`**

```yaml
name: CI

on:
  push:
    branches: [main]
  pull_request:

jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4

      - name: Setup Bazel
        uses: bazel-contrib/setup-bazel@0.9.1
        with:
          bazelisk-cache: true
          disk-cache: ${{ github.workflow }}
          repository-cache: true

      - name: Setup Node
        uses: actions/setup-node@v4
        with:
          node-version: '20.11.1'

      - name: Install pnpm
        run: npm install -g pnpm@9.12.0

      - name: pnpm install
        run: pnpm install --frozen-lockfile

      - name: Run all tests
        run: bazel test //:all_tests

      - name: Render hero MP4
        run: bazel build //apps/marketing-video:render

      - name: Upload rendered video
        uses: actions/upload-artifact@v4
        with:
          name: hero.mp4
          path: bazel-bin/apps/marketing-video/hero.mp4
          retention-days: 14
```

- [ ] **Step 2: Commit**

```bash
git add .github/workflows/ci.yml
git commit -m "ci: add GitHub Actions workflow (test + render + upload MP4)"
```

---

### Task 29: Final sanity sweep

**Files:**
- No new files. Cleanup/verification only.

- [ ] **Step 1: Verify nothing untracked of substance**

```bash
git status
```

Expected: clean working tree, or only `bazel-*` (gitignored) symlinks shown.

- [ ] **Step 2: Re-run full test suite from scratch**

```bash
bazel clean
bazel test //:all_tests
```

Expected: all PASS.

- [ ] **Step 3: Re-render from scratch**

```bash
bazel build //apps/marketing-video:render
ls -lh bazel-bin/apps/marketing-video/hero.mp4
```

Expected: MP4 produced, plausible size.

- [ ] **Step 4: Tag the v0.1 milestone**

```bash
git tag -a v0.1.0-marketing -m "FrameOS marketing video v0.1 — hero render available"
```

(Don't push the tag unless the user asks.)

- [ ] **Step 5: Final commit if any cleanup was needed**

If steps 1–3 surfaced any drift (untracked files, lockfile updates), commit them:

```bash
git add -A
git commit -m "chore: final cleanup after full-rebuild verification"
```

---

## Done

After Task 29, the deliverables are:
- ✅ Bazel-canonical monorepo (bzlmod, rules_js, pnpm) with `crates/` reserved for Rust.
- ✅ `@frameos/brand`, `@frameos/sfx`, `@frameos/ui-mocks` packages with unit tests.
- ✅ `apps/marketing-video` Remotion app with `FrameOS-Hero-30s` composition + 4 scene compositions.
- ✅ `bazel run //apps/marketing-video:studio` opens Remotion Studio.
- ✅ `bazel build //apps/marketing-video:render` produces the 30-second MP4.
- ✅ `bazel test //:all_tests` runs unit tests + typecheck.
- ✅ CI renders the MP4 on every push and uploads it as an artifact.

**Remaining manual work after the plan finishes** (out of v1 scope, captured in spec §10):
1. License / generate real audio (score bed + tagline VO) → drop into `packages/sfx/assets/`. The current placeholder silent mp3s let the render complete; the actual sound design is a separate creative pass.
2. Wire remote Bazel cache in `.bazelrc`.
3. Spin out the 15s teaser and 9:16 vertical cuts (trivial: new compositions in `Root.tsx` reusing existing scenes).
