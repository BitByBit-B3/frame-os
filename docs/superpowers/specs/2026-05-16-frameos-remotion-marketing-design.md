# FrameOS Marketing Video — Design Spec

**Date:** 2026-05-16
**Status:** Approved through brainstorming. Awaiting implementation plan.
**Repo:** `frameos/` monorepo (empty as of this spec)

---

## 1. Goal

Build the first marketing artifact for FrameOS — a 30-second cinematic hero video that takes an investor / general tech audience from "editing is broken" to "FrameOS auto-edits it in seconds." The work doubles as a *design rehearsal* for the real product UI: the FrameOS interface mocked up for the video lives in a reusable package and becomes the visual spec for the actual editor.

This is also the moment the monorepo gets bootstrapped. The structure must accommodate Rust crates arriving later without rework.

## 2. Decisions captured (from brainstorming)

| Question | Decision |
|---|---|
| Audience | Investors / general tech |
| Narrative | Pain → Magic (auto-edit hero) |
| Runtime | 30 seconds, 1920×1080, 30 fps |
| Aesthetic | Dark cinematic, Linear/Cursor-coded |
| Accent color | Violet `#8b5cf6` |
| UI source | Mocked in Remotion as a shared package |
| Scope of v1 | One hero video, factored into reusable scenes/packages |
| Audio | Cinematic score + SFX + single tagline VO at outro |
| Build system | Bazel 7+ with bzlmod (per Bazel-recommended setup) |
| JS rules | Aspect Build's `rules_js` with pnpm |
| Rust slot | `crates/` reserved; `rules_rust` declared in `MODULE.bazel`, no targets yet |

## 3. In-scope / out-of-scope

**In scope (v1):**
- Bazel-canonical monorepo scaffold (bzlmod, rules_js, rules_ts, rules_swc, rules_rust declared)
- `apps/marketing-video` Remotion app with the four scenes
- `packages/brand`, `packages/ui-mocks`, `packages/sfx`
- Bazel targets for studio (devserver), render, still, typecheck, lint
- Verification ladder (per-scene stills, typecheck, full render smoke)
- Manifest-only SFX package (audio assets get dropped in later)

**Out of scope (v1):**
- Suno / ElevenLabs API integration for audio generation (manual drop-in)
- Vertical 9:16 cut and 15s teaser cut (package factoring makes these trivial later)
- Landing page (`apps/site`) — reserved slot only, not built
- Rust crates — reserved `crates/` directory only
- Remote Bazel cache wiring — `.bazelrc` ships with a commented-out creds slot
- Render farm / Remotion Lambda — local renders only

## 4. Monorepo architecture

### 4.1 Build system

- **Bazel 7+** with **bzlmod** (`MODULE.bazel`). The `WORKSPACE.bazel` file exists only as a thin shim where required by the bootstrapper.
- **`.bazelversion`** pins the exact Bazel version so contributors and CI agree.
- **`.bazelrc`** holds common flags, JS toolchain options, and a commented `--remote_cache=` block for future BuildBuddy/Nx/self-host wiring.

### 4.2 Modules loaded in `MODULE.bazel`

| Module | Why |
|---|---|
| `aspect_rules_js` | JS workspace + pnpm-driven npm linking |
| `aspect_rules_ts` | Strict TS compile honoring Remotion's tsconfig |
| `aspect_rules_swc` | Fast TS transform for the devserver |
| `rules_rust` | Declared, no targets — activates when first crate lands |
| `rules_oci` | Reserved for future container builds (render-farm worker images) |

### 4.3 Package manager

**pnpm** is required by `rules_js` (it reads `pnpm-lock.yaml` to materialize `node_modules` into the Bazel sandbox). Single root `pnpm-workspace.yaml` lists `apps/*` and `packages/*`.

### 4.4 Directory layout

```
frameos/
├── MODULE.bazel
├── WORKSPACE.bazel           # thin shim
├── .bazelrc
├── .bazelversion
├── BUILD.bazel               # root: alias targets, format/lint aggregations
├── pnpm-workspace.yaml
├── pnpm-lock.yaml
├── package.json              # workspace root: scripts pass-through to bazel
├── tsconfig.base.json        # shared compiler options
├── apps/
│   └── marketing-video/
│       ├── BUILD.bazel       # :studio, :render, :still_*, :typecheck, :lint
│       ├── package.json
│       ├── remotion.config.ts
│       ├── tsconfig.json
│       ├── src/
│       │   ├── Root.tsx
│       │   ├── schema.ts
│       │   ├── compositions/HeroVideo.tsx
│       │   ├── scenes/
│       │   │   ├── 01-PainScene.tsx
│       │   │   ├── 02-TriggerScene.tsx
│       │   │   ├── 03-MagicMontage.tsx
│       │   │   └── 04-Outro.tsx
│       │   └── primitives/
│       │       ├── CameraPush.tsx
│       │       ├── FilmGrain.tsx
│       │       ├── Spotlight.tsx
│       │       └── TextReveal.tsx
│       └── public/           # fonts copied in, sfx copied via copy_to_bin
├── packages/
│   ├── brand/
│   ├── ui-mocks/
│   └── sfx/
├── crates/                   # reserved for Rust — contains .gitkeep only
└── docs/
    └── superpowers/specs/
        └── 2026-05-16-frameos-remotion-marketing-design.md  (this file)
```

## 5. Remotion app

### 5.1 Composition

- `id`: `"FrameOS-Hero-30s"`
- Dimensions: **1920 × 1080**, **fps: 30**, **durationInFrames: 900**
- `defaultProps` typed via Zod schema in `src/schema.ts`. Schema fields: tagline string, accent color, scene timing offsets. All copy lives in props, not hardcoded in scenes — re-rendering with different text is a props swap.

### 5.2 Scene composition rule

`HeroVideo.tsx` sequences scenes with `<Sequence from={...} durationInFrames={...}>`. **Scenes never import each other.** Every scene imports only from:
- `packages/ui-mocks` (FrameOS UI components)
- `packages/brand` (tokens, easings, fonts)
- `packages/sfx` (sound manifest)
- `./primitives` (local motion helpers)

This enforces isolation: each scene is independently understandable and renderable as a still during review.

### 5.3 Motion vocabulary (enforced via `packages/brand`)

- All animations use `interpolate()` + Bezier easings or `spring()`. **No CSS transitions, no Tailwind animation classes** (Remotion render restriction).
- House easings:
  - `ENTRANCE` = `Easing.bezier(0.16, 1, 0.3, 1)` (expo-out, confident)
  - `EXIT` = `Easing.bezier(0.7, 0, 0.84, 0)` (expo-in, decisive)
- House spring `SPRING_ARRIVE` = `{ damping: 200, mass: 0.5, stiffness: 100 }` for any "thing arrives" beat.
- Camera pushes are spring-driven scale **and** y-translate together (pure scale feels flat).

### 5.4 Design tokens (`packages/brand`)

| Token | Value |
|---|---|
| `bg` | `#07070a` (not pure black — pure black kills the glow) |
| `fg` | `#f5f5f7` |
| `accent` | `#8b5cf6` (violet) |
| `accent-glow` | `rgba(139, 92, 246, 0.4)` |
| `muted` | `#6b7280` |
| Display type | Geist Sans 400 / 500 / 600 |
| Mono type | Geist Mono (chat + commands) |
| Display tracking | `-0.02em` on headlines |
| Display line-height | `1.1` on headlines |

## 6. 30-second storyboard

### Act 1 — PAIN (0:00–0:08)

| Time | Visual | Audio |
|---|---|---|
| 0:00–0:02 | Black. Geist Mono tag fades up bottom-center: `47 clips. 6 hours in.` Single waveform pulse. | Distant clock tick, low rumble |
| 0:02–0:05 | Camera z-pushes into a swarm of tiny video-thumbnail strips cascading from every edge. Multiple cursor-arrows scrubbing. Desaturated. Floating text scraps: `trim`, `ripple`, `undo`, `where's that B-roll???` | Mouse clicks, scrubber drags |
| 0:05–0:08 | Stack collapses. Whole frame jitters (subtle camera shake). Red line flashes: `Premiere has crashed.` Hard cut. Two frames pure black. | Crunch then silence |

### Act 2 — TRIGGER (0:08–0:12)

| Time | Visual | Audio |
|---|---|---|
| 0:08–0:10 | Black. A mono cursor blinks center. Typewriter: `/auto-edit`. First appearance of violet — the slash command glows. | Type ticks, single Enter keystroke |
| 0:10–0:12 | Command lifts and stretches into a horizontal violet light bar sweeping left-to-right. FrameOS UI assembles itself out of the light — timeline bottom, preview top-right, chat anchored left. | Whoosh, score enters, sub-bass hit |

### Act 3 — MAGIC MONTAGE (0:12–0:26)

Chat panel stays anchored left. Messages are already-sent (the AI keeps up — the user never has to wait mid-edit; that's the subtext). Right side cycles through each action's result. Pacing tightens ~50ms per beat.

| Time | Chat message | Visual right side | SFX |
|---|---|---|---|
| 0:12–0:14 | "Cut this to 60 seconds, vlog vibe" | Timeline clips snap and rearrange in realtime | Rapid clicks |
| 0:14–0:16 | "Add b-roll where I'm talking about the mountain" | Preview cross-fades to a Veo 3 mountain drone shot, then back | Soft whoosh |
| 0:16–0:18 | "Make it cinematic" | LUT bars slide, image warms and contrasts visibly | Low resonant tone |
| 0:18–0:20 | "Add music — pensive but hopeful" | Waveform draws across timeline; meters pulse | Score briefly fades up (foreshadows the outro track) |
| 0:20–0:22 | "Smooth transitions between scenes" | Two timeline clips morph with a generated light-leak transition | Airy whoosh |
| 0:22–0:24 | "Captions, and find where I mention the launch" | Caption blocks pop along timeline; one zooms forward + highlights | Synth pluck per caption |
| 0:24–0:26 | "Stabilize the shaky shot and pick a thumbnail" | Side-by-side stabilize preview; thumbnail tiles flick, one locks with a ring | Lock-in click |

By 0:26 the timeline is full and polished — direct visual rhyme against the chaos at 0:00.

### Act 4 — OUTRO (0:26–0:30)

| Time | Visual | Audio |
|---|---|---|
| 0:26–0:28 | FrameOS UI slides off-frame. Pure black. Violet horizon line returns and sweeps. Wordmark **FrameOS** materializes letter-by-letter, Geist Sans 600, large. | Score peaks, sustained |
| 0:28–0:30 | Tagline appears below in Geist Mono small caps: `edit at the speed of thought.` VO speaks it as it draws on. 1.5s hold. Fade to black. | VO line: "Edit at the speed of thought." |

## 7. Supporting packages

### 7.1 `packages/brand`

Pure module, no React. Exports the design tokens.

```
brand/src/
├── colors.ts        # bg, fg, accent, accent-glow, muted (as const)
├── easings.ts       # ENTRANCE, EXIT, SPRING_ARRIVE
├── type.ts          # font families, weights, tracking constants
├── fonts.ts         # loadFont() calls for Geist Sans + Mono (@remotion/google-fonts)
└── index.ts
```

### 7.2 `packages/ui-mocks`

The FrameOS UI as composable React. Each component is purely presentational — props in, pixels out. **No state, no Remotion-specific imports**, so the same components will be reusable in the future landing page.

```
ui-mocks/src/
├── FrameOSShell.tsx           # chrome: title bar, side panel slots
├── FrameOSTimeline.tsx        # accepts clips: Clip[], scrubbing: number
├── FrameOSChat.tsx            # accepts messages: Message[]
├── FrameOSPreview.tsx         # accepts src + scrubbing — wraps Remotion <Video> internally
├── FrameOSCaptions.tsx        # caption-block overlay (used at beat 6)
├── primitives/
│   ├── Button.tsx
│   ├── Bubble.tsx
│   ├── Waveform.tsx
│   ├── LUTBars.tsx
│   └── ThumbnailTile.tsx
├── types.ts                   # Clip, Message, CaptionBlock, etc.
└── index.ts
```

Scenes drive these by interpolating their props frame-by-frame (e.g. `<FrameOSTimeline clips={clipsAt(frame)} />`). **The UI never animates itself — Remotion drives it.** This is the rule that keeps `ui-mocks` reusable outside Remotion.

### 7.3 `packages/sfx`

```
sfx/
├── assets/
│   ├── whoosh.mp3
│   ├── click.mp3
│   ├── tick.mp3
│   ├── sub-hit.mp3
│   ├── pluck.mp3
│   ├── lock-in.mp3
│   ├── type.mp3
│   ├── score-bed.mp3
│   └── vo-tagline.mp3
├── BUILD.bazel
├── manifest.ts        # type-safe registry: SFX.whoosh, SFX.click, ...
└── index.ts
```

Audio assets land in `apps/marketing-video/public/sfx/` via a Bazel `copy_to_bin` rule so `staticFile()` finds them at render time. **v1 ships the manifest with filename references only** — the actual mp3 files are dropped in once licensed or generated (Suno for the score bed, ElevenLabs for the VO).

## 8. Bazel targets

`apps/marketing-video/BUILD.bazel`:

| Target | Purpose | Command |
|---|---|---|
| `:lib` | `js_library` for all `src/**` | (transitive dep) |
| `:studio` | `js_run_devserver` — Remotion Studio with hot reload | `bazel run //apps/marketing-video:studio` |
| `:render` | `js_run_binary` — produce the 30s MP4 to `bazel-bin/` | `bazel build //apps/marketing-video:render` |
| `:still_pain`, `:still_trigger`, `:still_magic`, `:still_outro` | One-frame stills per scene midpoint | `bazel build //apps/marketing-video:still_*` |
| `:typecheck` | `js_test` running `tsc --noEmit` | `bazel test //apps/marketing-video:typecheck` |
| `:lint` | `js_test` running `eslint` | `bazel test //apps/marketing-video:lint` |

Root `BUILD.bazel` provides convenience aliases (`//:studio`, `//:render`) that point at the marketing-video targets.

## 9. Verification strategy

Remotion is a visual product — typechecks don't prove anything renders correctly. Required verification ladder before claiming any work complete:

1. **Per-scene stills** — `bazel build //apps/marketing-video:still_*`. Fast (~5s each). Catches layout breakage cheaply.
2. **Typecheck** — `bazel test //apps/marketing-video:typecheck`. Validates Zod schema against `defaultProps`.
3. **Lint** — `bazel test //apps/marketing-video:lint`.
4. **Full render smoke** — `bazel build //apps/marketing-video:render`. Produces the 30s MP4. Required on every PR.
5. **Manual visual review** — `bazel run //apps/marketing-video:studio`. Cannot be skipped — system prompt is explicit that UI changes need a real visual check before claiming done.

## 10. Open follow-ups (not blocking v1)

- License or generate the score bed (Suno) and tagline VO (ElevenLabs)
- Wire BuildBuddy or self-hosted remote cache in `.bazelrc`
- Spin out 15s teaser + 9:16 vertical cut from existing scene components
- Build `apps/site` landing page that consumes `packages/ui-mocks` and embeds the rendered video
- First Rust crate (`crates/frame-engine`?) — activates `rules_rust` toolchains
- CI: GitHub Actions workflow that runs `bazel test //...` + uploads the rendered MP4 as a build artifact
