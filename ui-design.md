# FrameOS — UI Design Specification

> **paste this whole file into Claude Design.** it's the visual + interaction spec for FrameOS: a chat-first AI video editor that combines the timeline depth of DaVinci Resolve + Premiere Pro, the programmatic flexibility of Remotion, and the conversational ergonomics of Cursor / Claude Code / Lovable.
>
> **filename note:** this file lives alongside the engineering `DESIGN.md` (architecture, infra, hackathon timebox). this one is the *UI/UX* spec only — what the screens look like, how they behave, what every component does. nothing in here contradicts `DESIGN.md` or `NOT-DOING.md`.
>
> **target stack:** Tauri 2 desktop shell · React + TypeScript + Tailwind + shadcn/ui webview · Remotion Player for preview · Zustand for state · Lucide icons.

---

## 0. Reading this doc

- §1–3 are the *flavor* — pitch, principles, design tokens.
- §4 is the global *layout system* every screen sits in.
- §5 is the *page inventory* — every screen FrameOS ships.
- §6 is the *page-by-page spec* — what each screen contains, how it behaves.
- §7 is the *component library* — primitives reused across pages.
- §8 is *interaction patterns* — shortcuts, drag-drop, right-click, undo.
- §9 is *states* — empty, loading, error, success.
- §10 is the *JSON timeline schema* — the data shape every screen reads/writes.
- §11 is *AI-first patterns* — chat, tool calls, generation, versioning.
- §12 is *edge cases* — the boring-but-critical stuff most editors get wrong.
- §13 is *accessibility + i18n*.
- §14 is *out of scope* (hard cuts, see `NOT-DOING.md`).

---

## 1. The Vision

**FrameOS is what happens when you cross Cursor with DaVinci Resolve.** You drop in raw footage. You talk to it like you'd talk to a video editor sitting next to you. It builds an editable timeline in 60 seconds. You iterate — by chat, by mouse, by keyboard — until it's done. It exports MP4.

It is NOT:
- A one-shot autopilot ("type prompt → get final video") — those exist (OpusClip, Vizard, Klap) and they're soulless.
- A rough-cut handoff tool ("AI roughs it, you finish in Premiere") — Eddie AI does this and reviewers say the cuts feel "disjointed".
- A text-as-timeline transcript editor ("delete the sentence to delete the clip") — Descript owns this and the precise-timing editing is painful.

It IS:
- A real NLE you'd recognize as Premiere / Resolve at a glance.
- An AI assistant that lives in a chat panel, holds the entire project in context, and edits on the same timeline you edit.
- A live-generation surface — Veo b-roll, Lyria music, Imagen thumbnails stream INTO the timeline as they finish, with placeholders showing progress in-place.

---

## 2. Core Design Principles

1. **Chat is the primary UI; the timeline is the workspace.** The chat panel is always visible. Every AI action surfaces as a tool-call card with inputs, outputs, and an Undo. Users should never wonder "what did the AI just do."
2. **The timeline is non-negotiable.** Not a transcript-editor. Not a slot-machine of viral clips. A real, multi-track, draggable, JKL-scrubbable, ripple-deletable NLE timeline. If users can't recognize it as one within 2 seconds, we lost.
3. **Every AI mutation is reversible in one keystroke.** Cmd+Z undoes the entire result of a chat turn — whether it inserted one clip or restructured the whole timeline. No "are you sure?" mid-flow.
4. **Generation is progressive, not blocking.** When Veo / Lyria / Imagen run, the timeline shows a *placeholder clip* with a shimmer; the user keeps editing. Result swaps in when ready.
5. **Surface intent, not state.** Don't show "the model is at temperature 0.7" — show "drafting captions in viral style". Status pills are verbs, not nouns.
6. **Dark by default, with intent.** Editors live in dark UIs because video lives in dark UIs. The accent color is the only saturated thing on screen — everything else is a calibrated gray scale.
7. **Hover-scrub everywhere a thumbnail lives.** Premiere / Resolve do this on bin clips. We do this on bin clips AND timeline clips AND chat result cards. Costs nothing, screams "real editor".
8. **Keyboard parity with Premiere/Resolve for the top 12 shortcuts.** JKL, Space, I/O, V/C/B, M, N, Cmd+Z, Cmd+S, Shift+Delete. Muscle memory transfers, users feel at home.
9. **The status bar is honest.** Autosave state, Gemini connection, active jobs all visible at the bottom of every screen. Never silent.
10. **Empty states are onboarding.** Every blank surface (empty timeline, empty chat, empty asset bin) has a suggested action that teaches the next thing to do.

---

## 3. Design Tokens

### 3.1 Color (OKLCH-derived, dark-first)

| Token | Value (dark) | Value (light) | Use |
|---|---|---|---|
| `--bg-canvas` | `oklch(14% 0.01 270)` ≈ `#101114` | `oklch(98% 0 0)` ≈ `#fafafa` | full-app background |
| `--bg-panel` | `oklch(18% 0.01 270)` ≈ `#16181d` | `oklch(96% 0 0)` ≈ `#f3f3f3` | sidebar, inspector, chat panel |
| `--bg-panel-2` | `oklch(22% 0.01 270)` ≈ `#1e2128` | `oklch(94% 0 0)` ≈ `#ededed` | nested cards inside panels |
| `--bg-timeline` | `oklch(11% 0.005 270)` ≈ `#0c0d10` | `oklch(95% 0 0)` ≈ `#f0f0f0` | timeline canvas |
| `--bg-input` | `oklch(20% 0.01 270)` ≈ `#1a1d22` | `oklch(99% 0 0)` ≈ `#fcfcfc` | inputs, search boxes |
| `--fg-default` | `oklch(95% 0 0)` ≈ `#f0f0f0` | `oklch(15% 0 0)` ≈ `#1a1a1a` | body text |
| `--fg-muted` | `oklch(65% 0 0)` ≈ `#9c9c9c` | `oklch(45% 0 0)` ≈ `#666` | secondary text |
| `--fg-subtle` | `oklch(50% 0 0)` ≈ `#737373` | `oklch(60% 0 0)` ≈ `#8a8a8a` | tertiary, dim labels |
| `--border` | `oklch(28% 0.01 270)` ≈ `#2a2d33` | `oklch(88% 0 0)` ≈ `#dcdcdc` | dividers, panel edges |
| `--border-strong` | `oklch(40% 0.01 270)` ≈ `#494d55` | `oklch(78% 0 0)` ≈ `#c4c4c4` | active selection edges |
| `--accent` | `oklch(72% 0.18 250)` ≈ `#5b9eff` | same | brand, primary CTAs, playhead, selection ring |
| `--accent-hover` | `oklch(78% 0.18 250)` ≈ `#7eb2ff` | same | hover state of accent |
| `--accent-soft` | `oklch(72% 0.18 250 / 0.15)` | same | accent backgrounds (selected row tint) |
| `--success` | `oklch(72% 0.17 145)` ≈ `#37c878` | same | done states, retention high |
| `--warning` | `oklch(80% 0.16 80)` ≈ `#f0b020` | same | quota warnings, retention med |
| `--danger` | `oklch(65% 0.21 25)` ≈ `#e53e3e` | same | errors, retention low, destructive |
| `--gen` | `oklch(70% 0.20 305)` ≈ `#c87aff` | same | "AI-generating" state (lyria, veo, imagen) — magenta-violet on purpose so it reads "this is AI" |

**Accent presets** the user can pick from in Settings (single click, no color wheel): `#5b9eff` (default electric blue), `#37c878` (chartreuse), `#c87aff` (violet), `#ff7a5b` (coral), `#f0b020` (amber), `#8a8a8a` (gray = "minimal mode").

### 3.2 Typography

| Role | Family | Size | Weight | Tracking |
|---|---|---|---|---|
| Display (splash) | `Inter` | 32px | 700 | -0.02em |
| Heading 1 | `Inter` | 20px | 600 | -0.01em |
| Heading 2 | `Inter` | 16px | 600 | -0.005em |
| Body | `Inter` | 14px | 400 | 0 |
| Caption / label | `Inter` | 12px | 500 | 0.01em |
| Mono (timecode, code) | `JetBrains Mono` | 13px | 500 | 0 |
| Chat | `Inter` | 14px | 400 | 0 |
| Tool-call card title | `JetBrains Mono` | 12px | 600 | 0 |

Use `font-feature-settings: "cv11", "ss01"` on Inter for variable-width digits to be off (tabular nums for timecode).

### 3.3 Spacing scale

`4 / 8 / 12 / 16 / 24 / 32 / 48 / 64` — Tailwind's default. Don't invent in-between values.

### 3.4 Radii

`2px` (hairline accents) · `4px` (inputs) · `6px` (clip rectangles) · `8px` (cards, buttons) · `12px` (modals, large surfaces) · `999px` (pills).

### 3.5 Shadows

| Token | Value | Use |
|---|---|---|
| `shadow-popover` | `0 4px 16px rgba(0,0,0,0.4), 0 0 0 1px var(--border)` | dropdowns, palettes |
| `shadow-modal` | `0 24px 64px rgba(0,0,0,0.5), 0 0 0 1px var(--border)` | full modals |
| `shadow-toast` | `0 8px 24px rgba(0,0,0,0.35)` | toasts |
| `shadow-clip-selected` | `0 0 0 2px var(--accent) inset` | timeline clip selected |
| `glow-gen` | `0 0 12px var(--gen)` | generating clip placeholder pulse |

### 3.6 Motion

| Token | Curve | Duration |
|---|---|---|
| `motion-instant` | linear | 0ms (zero-state) |
| `motion-snap` | `cubic-bezier(0.16, 1, 0.3, 1)` | 120ms |
| `motion-smooth` | `cubic-bezier(0.45, 0, 0.55, 1)` | 220ms |
| `motion-pop` | spring (damping 200) | ~280ms |

**`@media (prefers-reduced-motion: reduce)`** — strip every animation longer than 60ms; replace shimmer with solid skeleton.

### 3.7 Icons

Lucide React (all 1.5px stroke, 16px or 20px size). Specific glyphs used: `Play`, `Pause`, `SkipBack`, `SkipForward`, `Scissors`, `Trash2`, `Undo2`, `Redo2`, `MessageCircle`, `Sparkles` (AI accent), `Wand2` (auto-edit), `Mic`, `Music`, `Image`, `Film`, `Captions`, `Layers`, `Settings`, `Search`, `Command`, `ArrowUpFromLine` (export), `Plus`, `MoreHorizontal`, `Eye`, `EyeOff`, `Lock`, `Unlock`, `Volume2`, `VolumeX`.

---

## 4. Global Layout System

### 4.1 Window chrome (Tauri)

- macOS: hide native titlebar; custom traffic-lights inset 12px from top-left; drag-region across the top 36px strip.
- Windows/Linux: standard chrome; custom 36px top strip below for app menu + workspace switcher.
- Min window size: `1280×720`. Below that, panels collapse aggressively (see 4.3).

### 4.2 The 5-zone editor grid (Edit, Color, Captions, Audio modes)

```
+--------------------------------------------------------------+
|  Top Bar (36px)  ·  workspace tabs · project title · cmd+K  |
+--------------+---------------------------+-------------------+
|              |                           |                   |
|   Asset      |   Preview / Viewer        |   Inspector       |
|   Browser    |   (Remotion Player)       |   (context-       |
|   (left,     |                           |   sensitive,      |
|   280px)     |                           |   320px)          |
|              |                           |                   |
+--------------+---------------------------+-------------------+
|                                                              |
|   Timeline (full-width, ~36% of height)                      |
|                                                              |
+-----------------------------------------+--------------------+
|                                         |                    |
|   Tool-call / Chat (right rail,         |                    |
|   400px, collapsible)                   |                    |
|                                         |                    |
+-----------------------------------------+--------------------+
|  Status Bar (24px) — playhead · autosave · gemini · jobs    |
+--------------------------------------------------------------+
```

Wait — that's 4 zones above the timeline + timeline + status. The chat panel is the 5th zone, docked right, overlaps the Inspector vertically (split or tab).

**Final grid:** at default 1440×900 viewport,
- Top bar: 36px
- Bottom status bar: 24px
- Middle: split into top-row (Asset Browser | Preview | Inspector ⇆ Chat tabs) at 58% height, Timeline at 42% height
- Left Asset Browser: 280px collapsible to 48px (icon rail)
- Right rail: 400px split between Inspector (top) and Chat (bottom), draggable splitter; OR tab-switch (Inspector ↔ Chat) when window <1400px

### 4.3 Responsive breakpoints

| Width | Behavior |
|---|---|
| ≥1600 | Full grid: 280 / fluid / 400 columns; Chat + Inspector both visible (vertical split in right rail). |
| 1280–1599 | Right rail becomes tabs (Chat OR Inspector, switchable). Default tab = Chat. |
| 1024–1279 | Asset Browser collapses to 48px icon rail. Click icon to flyout. |
| <1024 | Single-column emergency mode — chat fullscreen with preview overlay. (Hackathon-tier: just enforce min 1280.) |

### 4.4 Workspace tabs (top of Top Bar)

Five tabs (Resolve-style page switcher), centered in top bar:

`▸ Edit` · `Color` · `Captions` · `Audio` · `Deliver`

- Each tab is a full layout swap (not just panel re-shuffle). Different panels show in different modes — see §6.
- Active tab: solid `--accent-soft` background, `--accent` underline (2px).
- Inactive: `--fg-muted` text on transparent.
- Hover: `--bg-panel-2` background.
- Cmd+1 through Cmd+5 jumps between them.

### 4.5 Always-visible elements

These persist across all 5 editor workspaces:

- Top Bar (project title, workspace tabs, Cmd+K hint pill, Save indicator, Export button)
- Status Bar (playhead time, autosave, gemini status, job count)
- Right-side **Chat Panel** (always accessible — collapsible to a 36px edge sliver showing only `MessageCircle` icon)

---

## 5. Page Inventory

| ID | Page | Route | Description |
|---|---|---|---|
| P-00 | **Splash / Launcher** | `/` | first thing user sees — recent projects, new project, sample. |
| P-01 | **Onboarding** | `/onboarding` | 3-card swipe shown only on first launch ever. |
| P-02 | **New Project Wizard** | `/new` | drag-drop file or pick sample, set goal. |
| P-03 | **Editor — Edit Mode** | `/editor/:projectId` | the main 5-zone editor. |
| P-04 | **Editor — Color Mode** | `/editor/:projectId?mode=color` | primary wheels, LUT picker, parade scope. |
| P-05 | **Editor — Captions Mode** | `/editor/:projectId?mode=captions` | transcript + caption style picker + word-level editor. |
| P-06 | **Editor — Audio Mode** | `/editor/:projectId?mode=audio` | track mixer, lyria music shelf, voiceover gen, auto-duck. |
| P-07 | **Editor — Deliver Mode** | `/editor/:projectId?mode=deliver` | export presets, render queue. |
| P-08 | **Settings** | `/settings` | account, editor prefs, AI, integrations, hotkeys. |
| P-09 | **Command Palette** | overlay | global Cmd+K modal. |
| P-10 | **Generation Gallery** | overlay panel | view all veo / imagen / lyria gens for the project. |
| P-11 | **Version History** | overlay drawer | Lovable-style chat-turn ladder. |
| P-12 | **Crash Recovery** | modal | shown if `.tmp` file detected on launch. |
| P-13 | **Project Bundle Export** | modal | "Consolidate and transfer" — bundle project + assets. |

---

## 6. Page-by-Page Specs

### 6.0 (Global) Top Bar

`height: 36px · background: var(--bg-panel) · border-bottom: 1px solid var(--border)`

Layout left-to-right:
1. **App icon + project title** (left, 12px padding) — project title is editable on double-click (inline rename, Enter to commit, Esc to cancel). Unsaved dot (`●`, 4px circle, color `--warning`) sits 6px right of title if dirty.
2. **Workspace tabs** (center) — see §4.4.
3. **Right cluster** (right, 12px padding):
   - `Save status` pill — `✓ Saved` (success) / `Saving…` (muted with spinner) / `Failed to save` (danger).
   - `⌘K` keycap pill — placeholder hint that opens command palette on click.
   - `Export ↑` button — `--accent` filled, opens P-07 if not already there or triggers Quick Export.

### 6.1 P-00 Splash / Launcher

**Goal:** within 2 seconds of opening the app, user sees how to start.

Layout: centered card, max-width 720px, `--bg-canvas` background.

```
+-----------------------------------------------------+
|                                                     |
|        FrameOS                  ⌘K                  |
|        chat your video into existence               |
|                                                     |
|   +---------------------+   +-------------------+   |
|   | + New project       |   | Try the sample    |   |
|   | drag-drop a file    |   | hero-podcast.mp4  |   |
|   | or pick from disk   |   | (45 min, ready)   |   |
|   +---------------------+   +-------------------+   |
|                                                     |
|   Recent                                            |
|   +-----------------------------------------------+ |
|   | [thumb] podcast-ep-12   2 min ago      [...]  | |
|   | [thumb] vlog-iceland    yesterday      [...]  | |
|   | [thumb] course-intro    last week      [...]  | |
|   +-----------------------------------------------+ |
|                                                     |
|        Settings · About · Quit                      |
+-----------------------------------------------------+
```

**Components:**
- **Hero card** ("New project") — `bg-panel-2`, dashed `--border-strong` 2px border, drop target with `dragover` state (border becomes solid `--accent`, scale `1.02` via `motion-snap`).
- **Sample card** — solid `--bg-panel-2`, no border, thumbnail of hero footage on left, label + duration on right.
- **Recent list** — table with thumb (48×27 16:9), name (Inter 14 weight 500), relative time (Inter 12 muted), `[...]` menu (open / open folder / delete / rename).
- Empty recent state: `"Your projects appear here once you create one. Try the sample →"`

### 6.2 P-01 Onboarding

First launch only. Three cards in a horizontal swipe (or 3-step linear modal):

1. **Welcome** — "FrameOS is a chat-first AI video editor. Talk to it like you'd talk to an editor sitting next to you."
2. **Drop a video** — animated graphic of a file dropping into a window, with overlay text "Drag a video file in. Or use the sample."
3. **Try a prompt** — chat panel screenshot with `"make a 60-sec viral hook"` typed in.

Each card has: large illustration (placeholder), heading 1, body, `Next ›` button. Final card has `Get started` (accent filled). Skip link top-right.

### 6.3 P-02 New Project Wizard

Triggered from Splash → New Project, or from menu File > New.

Layout: full-window modal, `--bg-canvas` background.

**Step 1: drop a file**
- Big drop zone in the center (640×360, dashed border, drop-state visual).
- Below: "Or pick a file" link → native file dialog.
- Supported formats listed below in muted text: `MP4 · MOV · MKV · WebM · ProRes · HEVC`.
- Top-right: `Cancel` (closes wizard) and `Use sample` (skip to step 2 with hero footage).

**Step 2: set a goal (optional)**
- Title: "What are you trying to make?"
- Suggested chips (clickable): `60-sec viral hook` · `5-min YouTube cut` · `3 short-form clips` · `Podcast highlights` · `Just edit manually`
- Free text input below (placeholder: `or type your own…`)
- "Goal" feeds into `/auto-edit` prompt OR is skipped if user picks "Just edit manually" (opens empty editor).
- Buttons: `Back` (gray) · `Start ✨` (accent filled with sparkle icon, runs auto-edit on submit).

**Step 3: analyzing (auto-displayed after Start)**
- Full-screen loading with progress bar + stage labels:
  - "Uploading…" (0-30%, real progress)
  - "Gemini watching your footage…" (30-80%, fake-progressed across analysis)
  - "Building timeline…" (80-95%)
  - "Almost there…" (95-100%)
- Below: rotating insight ticker showing the transcript fragments as Gemini extracts them ("found 47 segments…", "identified 3 chapters…", "scoring retention curve…"). Visible-live-magic.

### 6.4 P-03 Editor — Edit Mode (the main screen)

This is THE page. Default workspace after opening any project.

#### 6.4.1 Asset Browser (left, 280px wide, collapsible to 48px)

**Header (40px):**
- Tabs: `Project` (default) · `Generated` · `Stock` (pexels search) · `Sample`
- Search input below (placeholder: `Search clips, transcripts…`) — performs semantic search via Gemini when blurred for >300ms.

**View toggle (right of search):** `Icon ⊞` / `List ☰` toggle, 28px buttons.

**Body (Icon view, default):**
- 2-column grid of clip thumbnails (each ~112×63 16:9).
- Each thumbnail:
  - Background: thumbnail frame (extracted at clip duration / 3).
  - **Hover-scrub**: `mousemove` over thumbnail maps x-position to video.currentTime — thumbnail scrubs in place.
  - Duration badge bottom-right (mono, `0:45`).
  - Asset type badge top-left (camera icon for video, music note for audio, image for stills, sparkle for AI-generated).
  - Hover overlay: `+` icon to "insert at playhead", drag handle for drag-to-timeline.
- Below each thumbnail: clip name (truncated, 12px) and metadata in muted (`4K · 60fps · 2:34`).

**Body (List view):**
- Compact rows: thumb (32×18) · name · duration · resolution · fps · `[...]` menu.

**Empty state (Project tab):**
```
+---------------------------------+
|        [drop zone icon]         |
|  Drop video files here to start |
|  or chat: "use these 3 clips"   |
+---------------------------------+
```

**Generated tab:** grouped by generation type — `Veo b-roll (4)`, `Imagen thumbnails (3)`, `Lyria music (2)`. Each clip shows the prompt that made it on hover.

**Stock tab:** Pexels search bar at top, results as 2-column grid, click to add to project (also dragable to timeline).

**Footer (bottom of panel, 36px):** `+ Import` button (opens native file dialog) + `+ Generate` dropdown (b-roll / music / thumbnail).

#### 6.4.2 Preview / Viewer (center, flexible width)

**Layout:**
- 16:9 default aspect black-letterboxed frame, centered, 16px padding around.
- Below preview frame: transport controls + scrubber + timecode.

**Transport (40px tall):**
```
[«] [‹] [▶/⏸] [›] [»]    [I] [O]   0:01:23:14 / 0:05:32:00    [↻] [⏷] [⛶]
 jump  prev play next jump  in out  playhead / total            loop  speed  fullscreen
```

- Play/Pause is 32×32 accent filled circle (changes icon).
- `«` `»` jump to clip boundaries; `‹` `›` step 1 frame.
- `I` `O` set in/out marks.
- Timecode is mono, click to toggle frames vs seconds.
- `↻` toggle loop, `⏷` speed menu (0.25 / 0.5 / 1 / 1.5 / 2x), `⛶` fullscreen preview.

**Above preview frame (24px subtle header):**
- Composition picker dropdown (`Horizontal 16:9 ▾`) — switches between horizontal / vertical / square if multiple comp aspects defined.
- Quality picker (`Auto ▾`) — `Auto` / `Original` / `720p proxy`.

**Aspect-ratio overlay (toggle button bottom-right of preview frame):**
- Toggle "Show 9:16 safe area" — overlays semi-transparent black mask outside vertical safe zone.

**Loading state (Remotion mounting):**
- Centered spinner with text "Loading preview…"

**Error state:**
- Red-tinted frame with "Couldn't load this clip" + retry button.

#### 6.4.3 Inspector (right, 320px, top half of right rail if Chat below)

Context-sensitive. Shows different content based on what's selected.

**No selection state:**
- Project metadata: title, fps, duration, aspect ratio.
- "Auto-edit" big button (accent, runs the killer pipeline with the saved goal).

**Clip selected (most common):**
- **Header:** clip name (editable), duration, source.
- **Transform** accordion (open default):
  - Position X / Position Y (sliders + numeric, default 0/0)
  - Scale (slider 0–400%, default 100%)
  - Rotation (slider -180° to 180°, default 0)
  - Opacity (slider 0–100%, default 100%)
- **Trim** accordion:
  - In point / Out point (timecode inputs)
  - Visual mini-scrubber showing trim region on the clip's full duration
- **Speed** accordion:
  - Playback rate slider (0.25–4x, with 1x detent)
  - "Reverse" toggle
- **Audio** accordion:
  - Volume slider (0–200%, default 100%)
  - Mute toggle
  - "Detach audio" button — splits into separate audio clip
- **Animations** accordion (collapsible, empty by default):
  - List of `[+ Add animation]` choices: Fade in / Fade out / Slide / Pop / Custom
  - Each added animation shows: property · duration · easing dropdown · `[×]` remove
- **Effects** accordion:
  - Empty by default. `[+ Add effect]` opens picker with: Color filter (CSS filters) · Blur · Sepia · BW · Vignette · Custom.
- **State** accordion (only if `state !== "ready"`):
  - Shows generation status, prompt used, "regenerate" button, "swap for upload" button.

**Caption selected:**
- Caption text editor (multi-line)
- Style preset picker (5 thumbnails: Submagic, Minimal, TikTok, Subtitle, Custom)
- Font / weight / size / color overrides
- Position (top / center / bottom + offset)
- "Animate active word" toggle
- "Apply style to all captions" button

**Transition selected (the `+` dot between clips):**
- Type picker: Fade / Slide / Wipe / Flip / Clock Wipe / None
- Duration slider (1–60 frames)
- Direction (if applicable)
- Timing: Linear / Spring (damping/mass/stiffness if Spring)

**Audio track selected:**
- Music vs Voiceover vs SFX label
- Volume + ducking config (see Audio mode for full)

**Marker selected:**
- Name input, comment textarea, color picker (8 swatches), type (Comment / Chapter / Web link).

#### 6.4.4 Chat Panel (right, 400px, bottom half of right rail OR tabbed with Inspector)

**Header (40px):**
- Title: "Chat" (Inter 14 weight 600)
- `[+ New thread]` button (small, ghost) — creates a new chat scoped to the same project (project context is shared, threads aren't).
- `[⊕] Versions` button (opens P-11 Version History overlay)
- `[•••]` menu (Clear chat, Export chat, Settings)

**Conversation area (scrollable):**
- Messages stack bottom-aligned (newest at bottom, anchored).
- **User message:** right-aligned, max-width 80%, `--bg-panel-2` background, `12px` border radius, `12px` padding. Avatar = circle with user initial.
- **Assistant message:** left-aligned, max-width 95%, transparent background (no bubble — feels less constrained), inline markdown rendering, avatar = `Sparkles` icon in accent.
- **Tool-call card:** see §7.6 — appears inline within an assistant message, expandable.
- **Generation card:** see §7.7 — appears for veo/lyria/imagen jobs.
- **Versioning entry (Lovable-style):** every chat turn that mutated the timeline shows a `[⏮ Revert to before this]` button under the assistant message. Clicking it creates a new turn (does NOT destroy forward history) — full audit trail preserved.

**Composer (bottom, 80–200px expandable):**
- Multi-line textarea, `--bg-input` background, 8px radius, max 200px height (auto-expand to that, then scroll).
- Placeholder rotates between suggested prompts: `Make a 60-sec hook from this`, `Find the funniest moment`, `Add captions in viral style`, `Generate b-roll for the intro`.
- Below textarea:
  - **Attach** dropdown (`📎`) — attach clip from timeline, attach file from disk, attach screenshot of current frame.
  - **Voice input** (`🎤`) — push-to-talk (stretch).
  - **Mode toggle** (small chips): `Edit` (default — AI mutates timeline) / `Ask` (read-only Q&A, no mutations). Reduces accidental mutations during exploration.
  - **Send button** (right-aligned, accent filled) — replaces with **Stop** button while streaming (red filled).
- Suggested prompts as horizontal chip strip ABOVE composer when chat is empty: see §11.5.

**Streaming state:**
- Active assistant message has shimmer cursor (3-dot loader at end of streamed text).
- Each in-progress tool-call card shows pulse animation (status pill: `running ⏳`).

#### 6.4.5 Timeline (bottom, full-width, 36–42% of viewport height)

The crown jewel. Specced in detail in §7.1 because it's a beast.

#### 6.4.6 Status Bar (very bottom, 24px)

`background: var(--bg-panel) · border-top: 1px solid var(--border) · font: mono 12px`

**Left cluster:**
- Playhead time (mono, click to toggle frames/seconds): `00:01:23:14`
- ` / ` (muted) total duration: `02:45:00:00`
- ` · ` (muted) selection count if any: `2 clips selected`

**Right cluster (icon + label pairs):**
- Autosave: `● Saved` (success dot) / `● Saving…` (warning dot pulsing) / `● Save failed` (danger dot) — relative time on hover ("Saved 12s ago")
- Gemini connection: `● Gemini` (success/warn/danger) — tooltip on hover ("Connected · gemini-3-pro · 940ms p95")
- Backend connection: `● Backend` (success/warn/danger)
- Active jobs: `⚙ 3 jobs` — clickable, opens jobs panel popover showing current veo/lyria/imagen/transcribe/export jobs with progress bars.
- Notification bell: `🔔 2` — opens notification inbox.

### 6.5 P-04 Editor — Color Mode

Layout differs from Edit:

```
+--------------+---------------------------+-------------------+
|  Asset       |   Preview                 |  Scope            |
|  (left,      |   (with split-screen      |  (Parade,         |
|  280)        |   compare toggle)         |  toggleable)      |
+--------------+---------------------------+-------------------+
|   Color controls (full-width below preview)                  |
|   - Primary wheels (Lift / Gamma / Gain)                     |
|   - Tone sliders (Exposure / Contrast / Highlights / Shadows)|
|   - Saturation / Vibrance                                    |
|   - LUT picker (horizontal scroll of LUT preview tiles)      |
+--------------------------------------------------------------+
|   Timeline (compressed to filmstrip mode — see §7.1)         |
+--------------------------------------------------------------+
|   Status                                                     |
+--------------------------------------------------------------+
```

**Primary wheels:** three circular widgets (60–80px diameter), each with a center crosshair you drag. Below each: luma slider. Labels: `Lift` / `Gamma` / `Gain`. Reset button next to each.

**Tone sliders:** bipolar (centered 0), range -100 to +100. Six sliders horizontally: Exposure · Contrast · Highlights · Shadows · Whites · Blacks. Saturation + Vibrance below as a separate group.

**LUT picker:** horizontal scroll of 12 LUT preview tiles. Each tile is the current selected clip with the LUT applied (Remotion renders once on hover). Click to apply. Tile width 88px, height 50px (16:9). "Custom LUT" load button at end of scroll.

**Scope panel (right):** Parade by default (R/G/B columns). Dropdown to switch to Waveform / Vectorscope.

**Split-screen compare:** toggle in top-right of preview frame. Shows before/after with a draggable vertical divider.

**AI button (top-right of color controls):** `✨ Match color from reference` — opens dropdown to pick a reference clip; Gemini analyzes and applies inferred grading.

### 6.6 P-05 Editor — Captions Mode

```
+--------------+-----------------------------------+-------------------+
|  Style       |   Preview                         |  Transcript       |
|  Picker      |   (with captions burned in)       |  (scrollable,     |
|  (left 280)  |                                   |  click-to-jump,   |
|              |                                   |  edit-in-place)   |
+--------------+-----------------------------------+-------------------+
|   Timeline with caption track HIGHLIGHTED + word markers              |
+----------------------------------------------------------------------+
```

**Style Picker (left):**
- Vertical list of 8 caption preset cards (~120×80 each). Each card renders a live mini-preview of a sample line in that style.
- Presets: `Submagic` (big bold, word-highlight pop), `MrBeast` (yellow outlined, all-caps), `Hormozi` (highlighted-word color), `Minimal` (white sans-serif), `TikTok` (centered, bottom), `Cinematic` (lower-third black-bar), `Subtitle` (broadcast caption gray), `Custom` (opens style editor).
- Selected card has `--accent` border. Click to apply globally to all captions in the active caption track.
- Below presets: caption style editor (when "Custom" or "Edit current"):
  - Font family dropdown (system fonts + Google Fonts via `@remotion/google-fonts`)
  - Font weight (400 / 600 / 700 / 800 / 900)
  - Size (slider 16–96px)
  - Color (color picker)
  - Highlight (active-word) color (color picker)
  - Stroke (color + width)
  - Background (color + padding + radius)
  - Position (top / center / bottom toggle + offset slider)
  - "Animate active word" toggle (pop scale)
  - "Add emoji on keyword" toggle (Submagic-style, AI inserts emojis matching keywords)

**Transcript (right, 360px):**
- Scrollable list of paragraphs, broken by speaker / pause.
- Each word is its own span — clicking a word jumps playhead to that word's timestamp.
- Currently-spoken word has `--accent-soft` background.
- **Edit-in-place:** double-click a word to edit; Enter commits. Affects caption text but does NOT alter audio.
- **Delete word/sentence:** select text → Delete key — removes word from caption track AND optionally cuts that segment from timeline (modal asks). Descript-style.
- Top of transcript: search bar (Cmd+F focus) + speaker filter + "Regenerate transcript" button.

**Preview:**
- Same as Edit mode preview, but captions are rendered overlaid prominently.

**AI bar (top of mode):** `✨ Re-style all captions in viral style ▾` dropdown — applies a preset to all captions in one click.

### 6.7 P-06 Editor — Audio Mode

```
+--------------+---------------------------+-------------------+
|  Music       |   Preview (waveform-      |  Audio Inspector  |
|  Shelf       |   focused — big waveform  |  (selected        |
|  (Lyria      |   below preview frame)    |  audio track)     |
|  presets +   |                           |                   |
|  generated)  |                           |                   |
+--------------+---------------------------+-------------------+
|   Timeline (audio tracks emphasized — see §7.1.7)            |
+--------------------------------------------------------------+
```

**Music Shelf (left, 280):**
- **Generated** section: list of Lyria-generated tracks for this project. Each row: thumbnail-waveform + name + mood tag + duration + `▶` preview + drag-handle.
- **Generate new** card at top — opens a side panel:
  - Mood chips (`upbeat`, `chill`, `cinematic`, `tense`, `corporate`, `lofi`, `epic`)
  - BPM slider
  - Density slider (sparse → dense)
  - Length input (seconds)
  - `Generate ✨` button (calls Lyria via WebSocket; result streams in as a new track in the list, with progress dot)
- **Royalty-free** section: bundled royalty-free music (10 tracks) — same row format.

**Audio Inspector (right, 320):**
- When an audio track is selected:
  - Volume slider (0–200%)
  - **Ducking config:**
    - "Auto-duck under" multi-select chips: Dialogue / Music / SFX / Voiceover
    - Sensitivity slider
    - Duck level slider (dB to drop, default -18dB)
    - Fade duration ms
    - "Generate keyframes" button — Premiere-style, writes volume curve to the track
  - Mute / Solo toggles
  - "Detach from clip" if it was attached

**Quick action bar (top of mode):**
- `✨ Auto-duck music under voice` — one-click button, picks active music track + voiceover tracks and writes ducking curves.
- `✨ Generate voiceover from script` — opens modal to paste a script; Gemini Live API generates TTS as an audio track.
- `✨ Enhance speech` — applies de-noise + de-reverb to dialogue tracks.

### 6.8 P-07 Editor — Deliver Mode

```
+----------------------------+--------------------------------+
|  Export Settings           |   Render Queue                 |
|  (left, 360)               |   (right, fluid)               |
|                            |                                |
|  - Preset picker           |   [Job 1] viral-hook.mp4       |
|  - Format                  |   ████░░░░ 42%  · 1m 14s left  |
|  - Codec                   |   $0.04 accrued · cancel       |
|  - Resolution              |                                |
|  - Frame rate              |   [Job 2] full-edit-9x16.mp4   |
|  - Bitrate                 |   ✓ Done · 12.4 MB · Open      |
|  - Audio                   |                                |
|  - Range (full / in-out)   |   [Job 3] thumbnail.png        |
|  - File destination        |   ✓ Done · Open                |
|                            |                                |
|  [Render ▸]                |   [Clear completed]            |
+----------------------------+--------------------------------+
|   Timeline (collapsed to thumbnail strip)                   |
+-------------------------------------------------------------+
```

**Preset picker:**
- Buttons: `YouTube 1080p` · `YouTube 4K` · `TikTok 9:16 1080×1920` · `Instagram Reel` · `IG Square 1:1` · `Twitter` · `Audio only (MP3)` · `Custom`
- Each preset fills in format / codec / resolution / fps / bitrate. User can override after picking.

**Form fields below:**
- Format: MP4 / MOV / WebM / GIF / MP3 / WAV / PNG sequence
- Codec: H.264 / H.265 / VP9 / ProRes
- Resolution: dropdown of standard + custom
- FPS: 24 / 25 / 30 / 60
- Bitrate: slider with quality labels (Draft / Good / High / Lossless)
- Audio codec: AAC / MP3 / Opus / None
- Range: Full timeline / In-Out marks / Selected clips
- Destination: file path input + "Choose…" button (opens native dialog)
- Composition (if multi-aspect project): checkbox group "Also render Vertical 9:16 / Square 1:1"

**Render queue (right):**
- Each job is a card showing:
  - Filename
  - Progress bar with phase label: Rendering / Encoding / Combining / Done / Failed
  - Frame counter (`240 / 7200 frames`)
  - ETA (`1m 14s left`)
  - **Cost accrual** if Lambda render: `$0.04 accrued` (transparent cost ticker)
  - Buttons: Cancel (during) / Open / Reveal in Finder / Re-render (after done)
  - On failure: error message + "View log" + "Retry"
- "Clear completed" link at bottom.

**Quick Export shortcut:** Cmd+E from anywhere triggers Quick Export with last-used preset, no modal. Confirmation toast: "Export started — see Deliver for progress."

### 6.9 P-08 Settings

Dedicated page (not modal). Left sidebar nav + right content pane.

**Sidebar sections:**
- Account
- Editor
- Audio
- Video output
- Hotkeys
- AI
- Integrations
- About

**Account (mostly empty for hackathon):**
- Backend URL (input, default `http://localhost:30080`)
- "Sign in" button (placeholder, says "single-user mode")

**Editor:**
- Theme: Light / Dark / Auto (radio)
- Accent color: 6 preset swatches
- Language: dropdown (English only for now)
- Autosave: toggle (default on) + "every change" vs "every 30s" radio
- Default fps: 24 / 25 / 30 / 60
- Default aspect ratio: 16:9 / 9:16 / 1:1
- Show retention curve overlay: toggle
- Show heatmap overlay: toggle

**Audio:**
- Output device: dropdown (system devices)
- Master volume: slider
- "Auto-duck music under voice by default": toggle

**Video output:**
- Default export folder
- Default codec / bitrate (preferences)
- Hardware encoding: toggle (use VideoToolbox / NVENC if available)

**Hotkeys:**
- List of every action with current binding + "Edit" button (opens chord recorder modal)
- "Reset to defaults" link
- Conflict highlighting in red

**AI:**
- Gemini model: dropdown (Gemini 3 Pro / 2.5 Pro / 2.5 Flash)
- Generation aggressiveness: slider (Conservative / Balanced / Aggressive cuts)
- "Auto-stage Veo for hero clips": toggle (kicks generation in background as soon as auto-edit detects a slot)
- "Cache analysis": toggle (default on)

**Integrations:**
- Backend URL (same as Account)
- SeaweedFS endpoint
- API key status (read-only — keys live in k8s secret)

**About:**
- Version + build
- Open source credits
- "Report a bug" link

### 6.10 P-09 Command Palette (overlay)

`Cmd+K` opens a modal: full-screen overlay with central panel `560×fluid`, top-aligned 80px from top.

**Layout:**
```
+-----------------------------------------+
| 🔍  Type a command or search…    [Esc]  |
+-----------------------------------------+
| RECENT                                  |
| ▸ Trim selected clip            T       |
| ▸ Add marker                    M       |
+-----------------------------------------+
| SUGGESTED                               |
| ▸ Auto-edit with default goal  ✨       |
| ▸ Export current timeline       ⌘E      |
+-----------------------------------------+
| ACTIONS                                 |
| ▸ Split at playhead             ⌘K      |
| ▸ Delete selection              ⌫       |
| ▸ Ripple delete                 ⇧⌫      |
| ▸ Undo                          ⌘Z      |
| ▸ Save                          ⌘S      |
| ▸ Save as…                      ⇧⌘S     |
| ...                                     |
+-----------------------------------------+
| NAVIGATION                              |
| ▸ Jump to chapter 1                     |
| ▸ Jump to clip "intro"                  |
| ▸ Focus chat                            |
| ▸ Switch to Color mode          ⌘2      |
+-----------------------------------------+
| SEARCH RESULTS (when query matches)     |
| ▸ Transcript: "...about gemini..."      |
| ▸ Clip: "intro-take-3"                  |
+-----------------------------------------+
```

**Behavior:**
- Up/Down navigates, Enter executes, Esc closes.
- Typing filters across all sections (fuzzy).
- "Search" section appears when query >2 chars; performs transcript semantic search via Gemini (debounced 400ms).
- Recent stores last 5 executed commands per project.

### 6.11 P-10 Generation Gallery

Overlay panel (slides in from right, 480px wide). Shows all generations for the project, grouped by type.

**Tabs:** All · Veo · Imagen · Lyria · Failed

**Grid:**
- Veo / Imagen: 2-column thumbnail grid, hover-scrub for Veo, click-to-preview-modal for Imagen.
- Lyria: vertical waveform list with play buttons.

**Per-item actions:** Insert at playhead · Replace selected clip · Regenerate with same prompt · Edit prompt and regenerate · Delete · Reveal source URL (debug).

**Failed tab:** shows generation jobs that errored, with the error reason + Retry button.

### 6.12 P-11 Version History

Slides in from right (Lovable-style). Shows the chat-turn ladder.

**Layout:**
- Vertical list of "states", each is one of:
  - Chat turn ("AI auto-edited timeline" — with chat turn that caused it)
  - Manual edit ("You moved 3 clips")
  - Auto-save snapshot ("Snapshot at 12:34")
- Each state has: timestamp, summary, thumbnail of the timeline at that state, `[⟲ Revert to this]` button.
- Currently-active state highlighted with `--accent` left bar.
- Reverting creates a NEW state (does not destroy forward history — Lovable Versioning 2.0 pattern).

**Top of panel:** filter chips (`All` / `AI changes` / `Manual edits` / `Snapshots`).

### 6.13 P-12 Crash Recovery

Modal on app launch if `.tmp` file detected.

```
+----------------------------------------+
| ⚠  Unsaved work detected               |
|                                        |
| FrameOS crashed while editing          |
| "podcast-ep-12" 2 minutes ago.         |
| The last 7 changes were not saved.     |
|                                        |
| [thumbnail of recovered timeline]      |
|                                        |
| [Recover changes]  [Discard]  [Cancel] |
+----------------------------------------+
```

Recovering opens the project at the recovered state. Discarding deletes `.tmp` and opens last clean save.

### 6.14 P-13 Project Bundle Export

Modal triggered from File > Export Project Bundle.

```
+--------------------------------------------+
| Bundle project for sharing/archive          |
|                                            |
| Project: podcast-ep-12                     |
| Includes:                                  |
|   ✓ Timeline (.frameos JSON)               |
|   ✓ Analysis cache                         |
|   ✓ Chat history                           |
|   ✓ Source clips (3 files, 1.2 GB)         |
|   ✓ Generated assets (4 veo, 2 lyria)      |
|   ☐ Render outputs                         |
|                                            |
| Estimated bundle size: 1.4 GB              |
| Destination: [choose folder…]              |
|                                            |
|                  [Cancel] [Bundle ▸]       |
+--------------------------------------------+
```

Produces a tarball with everything. Used for archiving / handing off projects.

---

## 7. Component Library

### 7.1 Timeline (THE big one)

The timeline is its own complex sub-app. Specced in depth here.

#### 7.1.1 Anatomy

```
+---------------------------------------------------------------+
|  Ruler (timecode markings, chapter labels, retention curve)    |
+--------------+------------------------------------------------+
|  Track       |                                                |
|  Headers     |  Tracks (V1, V2 video on top; C1 captions;     |
|  (V/A/C      |  A1, A2 audio below)                           |
|  toggles)    |                                                |
+--------------+------------------------------------------------+
|  Mini-map (whole-timeline overview, draggable viewport rect)   |
+---------------------------------------------------------------+
```

#### 7.1.2 Ruler (top, 32px)

- Timecode tick marks (mono 11px), major at 1s intervals, minor at frame intervals (1f if zoomed in, else every N).
- Playhead = vertical `--accent` line, 2px wide, with triangular cap at top (16px tall).
- Markers visible as colored dots on the ruler, click to seek.
- Chapter labels overlaid as ticks with labels (when present).
- In/Out marks visible as bracket icons.
- **Retention curve overlay** (toggleable in settings) — semi-transparent area-chart drawn over the ruler, height 16px, color gradient from red (low) to green (high). Smooth `<path>` rendered.
- **Heatmap overlay** (toggleable) — gradient strip along the ruler bottom edge, color-coded for "strong moments" — green, "weak moments" — red.

#### 7.1.3 Track headers (left, 88px wide)

Each track row has a header with:
- **Track label** (`V1`, `V2`, `C1`, `A1`, `A2`) — mono 12px
- **Eye toggle** (visibility, default open)
- **Lock toggle** (clips on locked track can't be selected/moved)
- **Mute toggle** (audio only) — M button
- **Solo toggle** (audio only) — S button
- **Sync lock** (chain icon, ripple edits propagate across)
- **Track color swatch** (4px wide stripe on far left — pick from 6 colors via right-click)

#### 7.1.4 Track lanes (right of headers, flexible width)

Each track is a horizontal lane (40–64px tall depending on zoom).

**Video clips:**
- Filmstrip-style background: thumbnail frames sampled across the clip's visible width (every ~80px). Uses `OffthreadVideo` thumbnail generation or pre-extracted webp strip.
- Clip label (clip name, 11px mono) overlaid top-left, truncated.
- Duration label (mono 11px) bottom-right.
- Selected clip: `--accent` 2px inset border + glow.
- Trim handles: 6px draggable strips on left + right edges (cursor → `ew-resize`).
- Clip color: optional 3px stripe along bottom edge.

**Placeholder clips** (state `placeholder` or `loading`):
- Shimmer animation (linear-gradient sweeping left-to-right, 1.5s loop).
- `--gen` glow border (magenta-violet).
- Center icon: spinner + label "Generating Veo b-roll…" with elapsed timer.
- Sub-label: the prompt being used (12px muted).
- Clicking shows the generation card in chat.

**Audio clips:**
- Waveform rendered as vertical bars or a `<path>` (use `@remotion/media-utils`).
- Volume curve overlay: a green polyline showing the volume keyframes; draggable handles for editing.
- Ducked regions: darker tint where another track's voiceover triggers ducking.

**Caption clips (on caption track C1):**
- Each caption "page" is a short rectangle with the text inside, 11px.
- Active-page color = `--accent-soft` background.
- Active-word indicator: small triangle on the bottom edge pointing up at the current word.

**Transitions** (between adjacent clips):
- Rendered as a trapezoid/triangle straddling the edit point.
- Color `--gen` muted.
- Click to select; selection lights up Inspector.

#### 7.1.5 Mini-map (bottom strip, 32px)

- Shows the whole timeline at 100% compressed scale.
- A draggable viewport rectangle indicates current zoom region.
- Drag the viewport to scroll the timeline.
- Drag the viewport edges to zoom.
- Click anywhere on the mini-map to jump the viewport there.

#### 7.1.6 Zoom & scroll

- Trackpad pinch zooms (centered on cursor).
- Cmd + scroll = horizontal scroll.
- Cmd+= / Cmd+- zoom in/out.
- Cmd+0 fits whole timeline to viewport.
- "+ / -" buttons at top-right of timeline as fallback.
- Min zoom: whole timeline fits. Max zoom: 1 frame = 100px.

#### 7.1.7 Track variants by Editor mode

- **Edit mode:** all tracks shown, equal weight.
- **Color mode:** timeline compresses to "filmstrip mode" — single row showing thumbnails per clip (Resolve color-page style), 64px tall, no audio tracks visible.
- **Captions mode:** caption track highlighted (taller, `--accent-soft` background), other tracks dimmed but visible. Word-level boundary ticks shown on caption clips.
- **Audio mode:** audio tracks expanded (taller, waveforms big), video tracks compressed to ~24px strip.
- **Deliver mode:** timeline becomes filmstrip-only at the bottom of the screen, click clips to set Range = Selected.

#### 7.1.8 Multi-select

- Click selects one clip.
- Shift+click adds to selection.
- Cmd/Ctrl+click toggles in selection.
- Click-and-drag on empty timeline space draws a marquee rectangle (`--accent-soft` fill, `--accent` border).
- Esc deselects all.
- Cmd+A selects all on visible tracks.

#### 7.1.9 Drag-and-drop

- Drag a clip from Asset Browser → snaps to playhead position OR end of nearest track. Cursor shows insertion indicator (vertical line).
- Drag a clip within timeline → ghosted clip follows cursor; valid drop targets highlighted; snaps to playhead / other clips / markers (when snap on).
- Drag a clip to a different track → adjusts track assignment.
- Drop a file from OS onto timeline → uploads to Asset Browser AND inserts at drop position.

#### 7.1.10 Edit operations & tools

- **Selection tool (V)** — default; click to select, drag to move.
- **Razor tool (C)** — click on a clip to split at click point.
- **Ripple tool (B)** — drag edge: closes downstream gap.
- Other tools (slip, slide, rolling) — punted to v2; chat handles these intents.

**Default behaviors (no tool change needed):**
- Drag clip edge → trim (cursor flips to ew-resize when hovering edge).
- Hold Alt while dragging clip edge → ripple trim.
- Hold Shift while dragging clip → move without snap.
- Right-click clip → context menu (Cut · Copy · Paste · Delete · Ripple delete · Split here · Detach audio · Speed · Add transition · Add marker · Reveal in browser).

#### 7.1.11 Snap behavior

- Toggle with `N` (or button in toolbar).
- Snap targets (in priority): playhead → in/out marks → markers → other clip edges → grid (1s intervals).
- Visual snap indicator: yellow vertical line + small magnet icon.

#### 7.1.12 Markers

- Press `M` to add at playhead. Press `M` twice for dialog with name/color/comment.
- Markers visible as colored chevrons on the ruler.
- Right-click marker → Edit / Delete / Convert to chapter.
- Cmd+→ / Cmd+← jumps to next/previous marker.
- Chapter markers can be exported as YouTube description (copy button in Deliver mode).

### 7.2 Preview / Player

(Specced in §6.4.2; using Remotion `<Player>` underneath.)

### 7.3 Inspector

(Specced in §6.4.3.)

### 7.4 Asset Browser

(Specced in §6.4.1.)

### 7.5 Chat Panel

(Specced in §6.4.4.)

### 7.6 Tool-Call Card

Inline in chat messages when an AI tool runs. Critical for trust.

**States: `running` / `done` / `failed`**

```
+---------------------------------------------+
| 🛠  trim_clip                  running ⏳   |
|     clipId: "abc123"                        |
|     in: 0:05  →  out: 0:09                  |
|     [▸ Expand]                              |
+---------------------------------------------+
```

**When `done`:**
```
+---------------------------------------------+
| ✓  trim_clip                          done  |
|     clipId: "abc123"                        |
|     in: 0:05  →  out: 0:09                  |
|     Result: clip duration 4.0s              |
|     [▸ Expand]   [↩ Undo this step]         |
+---------------------------------------------+
```

**When `failed`:**
```
+---------------------------------------------+
| ✕  trim_clip                       failed   |
|     clipId: "abc123"                        |
|     Error: clip not found in current        |
|     timeline.                               |
|     [Retry]   [↩ Undo this step]            |
+---------------------------------------------+
```

**Expand reveals:** full JSON of inputs + outputs (`<pre>` block, mono font, syntax-highlighted).

**Card visual:** `bg-panel-2`, 8px radius, 1px border (success/danger/warning tint). Icon left, title + status pill, params, action buttons.

### 7.7 Generation Card

Appears in chat when veo / lyria / imagen is generating.

```
+---------------------------------------------+
| ✨ Generating b-roll with Veo               |
|    "cinematic shot of laptop on a desk"     |
|    [animated shimmer progress bar]          |
|    Estimated 60–90s · 18s elapsed           |
|    [Cancel]                                 |
+---------------------------------------------+
```

**On done:**
```
+---------------------------------------------+
| ✓ Generated b-roll                          |
|    [thumbnail with hover-scrub, 200×112]    |
|    Inserted at 0:34 on track V2             |
|    [Replace]   [Open in gallery]   [↩ Undo] |
+---------------------------------------------+
```

**On failure:**
```
+---------------------------------------------+
| ✕ Veo generation failed (took >5 min)       |
|    Used Pexels stock footage instead.       |
|    [↩ Undo]   [Try Veo again]              |
+---------------------------------------------+
```

### 7.8 Status Bar

(Specced in §6.4.6.)

### 7.9 Command Palette

(Specced in §6.10.)

### 7.10 Toasts

- Position: top-right, 16px from edges.
- Stack up to 3, queue rest.
- `--bg-panel-2` background, `shadow-toast`, 8px radius, 12px padding.
- Auto-dismiss after 2–8s depending on type (see §12.15).
- Always include `[×]` for manual dismiss.
- Optional CTA button on right (e.g., `Undo` after delete).
- Slide-in from right `motion-snap`, fade-out on dismiss.

### 7.11 Modals & Dialogs

- Center of viewport. Backdrop: black 60% opacity.
- Card: `--bg-panel`, `shadow-modal`, 12px radius, 24px padding, max-width 480px (or wider for specific cases).
- Title (Heading 1) + body + button row at bottom (right-aligned).
- Buttons: primary `--accent` filled, secondary `--bg-panel-2` outlined, destructive `--danger` filled.
- Esc closes (cancels). Enter executes default. Focus trapped.

### 7.12 Tooltips

- 300ms hover delay (none for keyboard focus).
- `--bg-panel-2` background, 12px text, 6px padding, 4px radius.
- Arrow pointing at trigger.
- Max-width 240px.
- Used for icon-only buttons + showing shortcuts.

### 7.13 Dropdowns / Selects

- shadcn-style. `--bg-input` trigger, `--bg-panel-2` menu, `shadow-popover`.
- Selected row: `--accent-soft` background.
- Hover: `--bg-panel-2` background.
- Keyboard navigable (up/down/enter/esc).

### 7.14 Sliders

- Track: `--border` 4px tall, full-width.
- Filled portion: `--accent`.
- Thumb: 16px circle, `--accent` filled, 2px white ring on focus.
- Numeric input on right (8 chars wide), double-click to edit precisely.
- Bipolar variant (centered 0): track centered, fill from center to thumb, dot indicator at 0.

### 7.15 Inputs

- `--bg-input` background, 4px radius, 1px `--border`.
- Focus: 2px `--accent` ring (outline-offset 1px).
- Error: 2px `--danger` ring + error text below.
- 14px font, 8px vertical padding, 12px horizontal.

### 7.16 Buttons

- **Primary:** `--accent` background, white text, 8px radius, 12×8 padding (or 16×10 for large).
- **Secondary:** `--bg-panel-2` background, `--fg-default` text, 1px `--border`.
- **Ghost:** transparent, `--fg-default` text. Hover: `--bg-panel-2`.
- **Destructive:** `--danger` filled.
- **Icon:** 32×32 (or 28×28 compact), ghost-style, icon centered.
- Sizes: `sm 28px` / `md 36px` / `lg 44px`.
- Disabled state: 40% opacity, cursor `not-allowed`.

### 7.17 Tabs

Used in workspace switcher, asset browser, settings.

- Active: `--accent-soft` background, `--accent` text, 2px underline.
- Inactive: `--fg-muted` text on transparent. Hover: `--bg-panel-2`.
- 8px horizontal padding, 6px vertical, 14px font.

### 7.18 Empty States

(Specced in §9.)

### 7.19 Skeletons & Shimmer

- Skeleton: solid `--bg-panel-2` rectangle, same shape as the content it replaces.
- Shimmer: linear-gradient overlay sweeping left-to-right, 1.5s loop. Use for content known to load in <3s.
- For >3s loads, use a progress bar with stage labels instead.

---

## 8. Interaction Patterns

### 8.1 Keyboard shortcuts (MVP — must work day 1)

| Shortcut | Action | Where |
|---|---|---|
| `Space` | Play / pause | global (when timeline focused) |
| `J` | Reverse playback (tap again = 2x, etc.) | timeline |
| `K` | Pause | timeline |
| `L` | Forward (tap again = faster) | timeline |
| `I` | Set in-point at playhead | timeline |
| `O` | Set out-point at playhead | timeline |
| `Shift+I` / `Shift+O` | Go to in / out | timeline |
| `,` / `.` | Step 1 frame back/forward | timeline |
| `Shift+,` / `Shift+.` | Step 5 frames | timeline |
| `M` | Add marker at playhead | timeline |
| `M` (twice) | Open marker dialog | timeline |
| `N` | Toggle snap | timeline |
| `V` | Selection tool | timeline |
| `C` | Razor tool | timeline |
| `B` | Ripple edit tool | timeline |
| `Cmd+K` | Open command palette | global |
| `Cmd+Z` / `Cmd+Shift+Z` | Undo / Redo | global |
| `Cmd+S` | Save | global |
| `Cmd+Shift+S` | Save As | global |
| `Cmd+E` | Quick Export (last preset) | global |
| `Cmd+/` | Focus chat input | global |
| `Cmd+1..5` | Switch workspace | global |
| `Delete` | Delete selection (leaves gap) | timeline |
| `Shift+Delete` | Ripple delete (closes gap) | timeline |
| `Cmd+A` | Select all clips on visible tracks | timeline |
| `Esc` | Deselect / close overlay | global |
| `Cmd++` / `Cmd+-` | Zoom timeline in/out | timeline |
| `Cmd+0` | Fit timeline to viewport | timeline |
| `?` | Show keyboard cheatsheet | global |

**Platform note:** macOS = ⌘, Windows/Linux = Ctrl. Tooltips render the platform-correct modifier label by reading `os.platform()` at boot.

### 8.2 Mouse interactions

- **Click** on clip → select.
- **Cmd+click** → toggle in selection.
- **Shift+click** → range select.
- **Double-click clip** → focus in Inspector + jump playhead to clip start.
- **Drag clip body** → move.
- **Drag clip edge** → trim.
- **Hold Alt + drag edge** → ripple trim.
- **Right-click** → context menu (see §7.1.10).
- **Scroll wheel** → vertical scroll.
- **Cmd + scroll** → horizontal scroll.
- **Pinch (trackpad)** → zoom (centered on cursor).
- **Two-finger drag (trackpad)** → pan.
- **Hover thumbnail** → scrub.

### 8.3 Drag-and-drop matrix

| From | To | Behavior |
|---|---|---|
| OS file | Asset Browser | Upload + register |
| OS file | Timeline | Upload + insert at drop position |
| OS file | Preview | Upload + replace current |
| Asset Browser clip | Timeline | Insert |
| Asset Browser clip | Preview | Set as Source clip (in/out playhead) |
| Timeline clip | Different track | Re-track |
| Timeline clip | Different position | Reorder |
| Generated card (chat) | Timeline | Insert at drop position |

### 8.4 Right-click context menus

**Clip:**
- Cut · Copy · Paste
- ───
- Split at playhead
- Detach audio
- Reverse
- Speed → (submenu of presets)
- ───
- Add transition → (fade / slide / wipe / …)
- Add animation → (entrance / exit)
- ───
- Replace with… → (file / pexels / regenerate via chat)
- ───
- Clip color → (6 swatches)
- ───
- Delete (Backspace)
- Ripple delete (Shift+Backspace)

**Empty timeline area:**
- Paste
- Add marker
- Insert from chat

**Timeline ruler:**
- Add marker
- Go to timecode…
- Toggle retention overlay
- Toggle heatmap

**Track header:**
- Rename
- Track color
- Lock / Unlock
- Mute / Unmute (audio)
- Sync lock toggle
- Delete track (empty only)

**Asset:**
- Insert at playhead
- Replace selected
- Reveal in folder
- Rename
- Delete

### 8.5 Undo behavior

- **One chat turn = one undo step.** If a single AI response calls `trim` + `move` + `insert`, that's one Cmd+Z.
- **One direct gesture = one undo step.** Dragging a clip end to retrim = one undo on mouse-up.
- **Batch operations** (auto-edit, "make 4 timelines") = one undo step labeled "Auto-edit".
- Depth: soft cap 100 steps; evict by memory pressure.
- Persistence: last 20 undo states survive app restart.
- The history panel (§6.12) lets you scrub to any past state — like git log + checkout.

### 8.6 Multi-select operations

When multiple clips selected:
- Move: drag any selected clip → all move together, maintaining relative offsets.
- Trim: ⚠ disabled (multi-trim is ambiguous; chat is the fallback).
- Delete: all selected removed in one undo step.
- Speed change: applies to each individually.
- Apply transition: applies between each adjacent pair on the same track.
- Inspector: shows "common properties" view — only properties that ALL selected items share.

### 8.7 Search behavior

- Cmd+F focuses the asset browser search.
- Cmd+Shift+F focuses the transcript search in Captions mode.
- Cmd+K palette has unified search across actions, clips, transcripts, markers.
- Search is async, debounced 300ms.
- Empty results show "No matches — try a broader term, or ask in chat".

### 8.8 Resizing panels

- Vertical splitters between Asset Browser ↔ Preview ↔ Inspector.
- Horizontal splitter between top area ↔ Timeline.
- Splitters: 4px hit area, 1px visible line. Cursor: `col-resize` / `row-resize` on hover.
- Drag to resize. Double-click to reset to default.
- Persisted to local cache (per project? per global? — global for hackathon).

---

## 9. States

### 9.1 Empty states

**First launch (P-00):**
- See §6.1 — "Drop a video or pick the sample".

**Empty timeline:**
```
+--------------------------------------------------+
|                                                  |
|        [drop zone graphic with chevron]          |
|                                                  |
|    Drop a video here to start                    |
|    or ask in chat:                               |
|    "Auto-edit a 60-sec hook from podcast.mp4"    |
|                                                  |
+--------------------------------------------------+
```

**Empty chat:**
```
+--------------------------------------------------+
| 👋  Try one of these:                            |
|                                                  |
| [Auto-edit a 60s viral hook]                     |
| [Find the funniest moment]                       |
| [Add captions in viral style]                    |
| [Generate b-roll for the intro]                  |
| [What is this video about?]                      |
|                                                  |
| or type below ↓                                  |
+--------------------------------------------------+
```

Suggested chips clickable, fill into composer with cursor at end.

**Empty asset browser:**
- Shown as part of empty timeline state since they're related.

**No search results:**
```
No clips match "whisper".
Try a broader term, or ask in chat:
[Show me moments where someone whispers]
```

**No generations yet (Generation Gallery):**
- "No generated assets yet. Use chat to generate b-roll, music, or thumbnails."

**No chat history (Version History):**
- "Make a change to see versions appear here."

### 9.2 Loading states

| Operation | Indicator |
|---|---|
| App boot | Splash → main editor in <500ms (or `Loading…` text if longer) |
| Open project | Progress bar with stage labels (Reading project / Loading assets / Building timeline) |
| Upload video | Per-file progress bar with stages (Uploading → Registering → Extracting metadata) |
| Analysis | Big progress bar with rotating insight ticker (see P-02) |
| Auto-edit | Same as analysis + "Building timeline" stage at end |
| Chat response | Streaming text with cursor at end |
| Tool call running | Tool-call card with shimmer |
| Veo generating | Generation card + placeholder clip in timeline (both shimmer) |
| Lyria generating | Generation card + audio track waveform shimmer |
| Export | Render queue card with progress bar + stage labels (Rendering → Encoding → Combining → Done) |
| Saving | Status bar dot pulses warning, then settles to success |

**Rule of thumb (Nielsen):** <0.1s no indicator, 0.1–1s spinner OK if exceeded, 1–10s spinner or skeleton, >10s progress bar mandatory.

### 9.3 Error states

| Error | UX |
|---|---|
| Backend offline | Top banner: "Reconnecting to FrameOS backend…" with retry every 5s exponential backoff. Editor works for loaded content. Chat shows "offline — will send when reconnected" |
| Gemini quota (429) | Persistent toast with countdown: "Gemini rate limit, retrying in 18s". Auto-retries. |
| Gemini key invalid | Full modal: "API key issue — backend cannot reach Gemini." (Single-user mode, user can't fix from desktop) |
| Veo timeout (>3 min) | Silent fallback to Pexels. Toast: "Used stock footage — Veo was slow. [Swap back]" |
| Network drops mid-upload | Resume from last chunk. Show "paused — will resume when online" |
| Export fails | Inline error in queue: "ffmpeg error — [view log] [retry]" |
| Asset 404 (purged from storage) | Red strike-through clip in timeline + "Asset offline — re-upload?" button |
| Analysis returns garbage | Retry once with stricter prompt. Second fail: "Couldn't understand the response. Try a simpler prompt." |
| Tool call fails | Tool-call card shows ✕ + error. Undo button still works. |
| Crash detected on launch | P-12 Crash Recovery modal |

**Universal:** never show raw error codes. Map to friendly messages in `lib/errors.ts`. Log raw to dev console.

### 9.4 Success states

| Event | Indicator |
|---|---|
| Save | Status bar `● Saved` (green dot) — no toast unless explicit Save As |
| Save As | Toast: "Saved to new file" |
| Delete clip | Toast: "Clip removed [Undo]" |
| Auto-edit done | Toast: "Auto-edit complete · 4 clips · 1:24 duration [View timeline]" |
| Veo done | Toast: "B-roll ready [View]" + clip swaps in timeline |
| Lyria done | Toast: "Music ready [Preview]" + track appears |
| Imagen done | Toast: "3 thumbnails ready [View]" |
| Export done | Toast: "Export complete · 12.4 MB [Show in Finder] [Open]" (8s) |
| Connection restored | Banner clears, toast: "Back online" (3s) |

---

## 10. Data Model — JSON Timeline Schema

This is the data that EVERY screen reads from and writes to. It's also the format the AI emits and mutates. Stored as `.frameos` JSON file.

```ts
// All time values in frames (fps-converted at UI consumption time)

type FrameOSProject = {
  version: "1.0";
  projectId: string;
  meta: {
    title: string;
    createdAt: number;       // unix ms
    updatedAt: number;
    fps: 24 | 25 | 30 | 60;
    thumbnailFrame: number;  // which frame to use as project thumbnail
  };

  compositions: Composition[];   // multi-aspect support
  durationInFrames: number;
  background: { kind: "color"; color: string } | { kind: "transparent" };

  tracks: VideoTrack[];          // V1, V2, V3...
  captions: CaptionTrack[];      // C1, C2... (usually one)
  audio: AudioTrack[];           // A1, A2, A3...

  markers: Marker[];
  inOut: { in?: number; out?: number };
  retention?: RetentionOverlay;
  heatmap?: HeatmapOverlay;
  chapters: Chapter[];

  assets: AssetRef[];            // dereferenced asset table
  generations: GenerationRecord[]; // veo/imagen/lyria jobs and outputs
  chatHistory: ChatTurn[];       // for the chat panel
  history: HistoryEntry[];       // version history (last 50 states ref)
};

type Composition = {
  id: string;
  label: string;
  width: number;
  height: number;
  aspectRatio: "16:9" | "9:16" | "1:1" | "4:5";
  isActive: boolean;
};

type VideoTrack = {
  id: string;
  label: string;                 // V1, V2...
  muted: boolean;
  hidden: boolean;
  locked: boolean;
  syncLock: boolean;
  color?: string;
  clips: Clip[];
  transitions: Transition[];
};

type Clip = {
  id: string;
  assetId: string;
  from: number;                  // start frame on composition timeline
  durationInFrames: number;
  trimBefore: number;            // source-side trim
  trimAfter: number;
  playbackRate: number;
  volume: number | VolumeCurve;
  muted: boolean;
  transform: Transform;
  animations: ClipAnimation[];
  effects: ClipEffect[];
  colorGrade?: ColorGrade;
  state: "ready" | "placeholder" | "loading" | "failed";
  placeholderMeta?: PlaceholderMeta;
  clipColor?: string;
  label?: string;
};

type Transform = {
  x: number; y: number;          // pixels from center
  scale: number;                 // 1 = 100%
  rotation: number;              // degrees
  opacity: number;               // 0..1
  anchorX: number; anchorY: number;
};

type ClipAnimation = {
  id: string;
  property: "opacity" | "scale" | "x" | "y" | "rotation";
  from: number;
  to: number;
  startFrame: number;            // local to clip
  durationInFrames: number;
  easing: Easing;
};

type Easing =
  | "linear" | "ease-in" | "ease-out" | "ease-in-out"
  | { bezier: [number, number, number, number] }
  | { spring: { damping: number; mass?: number; stiffness?: number } };

type ClipEffect = {
  id: string;
  kind: "blur" | "sepia" | "bw" | "vignette" | "filter";
  amount: number;
  // additional kind-specific fields
};

type ColorGrade = {
  lift: { r: number; g: number; b: number; luma: number };
  gamma: { r: number; g: number; b: number; luma: number };
  gain: { r: number; g: number; b: number; luma: number };
  exposure: number;
  contrast: number;
  highlights: number;
  shadows: number;
  whites: number;
  blacks: number;
  saturation: number;
  vibrance: number;
  lutId?: string;
};

type PlaceholderMeta = {
  kind: "veo" | "pexels-pending" | "manual" | "imagen";
  prompt?: string;
  jobId?: string;
  fallbackAssetId?: string;
};

type Transition = {
  id: string;
  between: [string, string];     // [clipIdLeft, clipIdRight]
  presentation: "fade" | "slide" | "wipe" | "flip" | "clockWipe";
  direction?: "from-left" | "from-right" | "from-top" | "from-bottom";
  durationInFrames: number;
  timing:
    | { kind: "linear" }
    | { kind: "spring"; damping: number; mass?: number; stiffness?: number };
};

type CaptionTrack = {
  id: string;
  label: string;
  source: "groq-whisper" | "gemini" | "manual" | "srt-import";
  language: string;
  captions: Caption[];           // word-level
  pages?: CaptionPage[];         // grouped for display, generated from captions
  style: CaptionStyle;
  pageMs: number;
  enabled: boolean;
};

type Caption = {                 // @remotion/captions Caption type
  text: string;
  startMs: number;
  endMs: number;
  timestampMs: number | null;
  confidence: number | null;
  speakerId?: string;
};

type CaptionPage = {
  startMs: number;
  endMs: number;
  tokens: { text: string; fromMs: number; toMs: number }[];
};

type CaptionStyle = {
  preset: "submagic" | "mrbeast" | "hormozi" | "minimal" | "tiktok" | "cinematic" | "subtitle" | "custom";
  fontFamily: string;
  fontSize: number;
  fontWeight: 400 | 600 | 700 | 800 | 900;
  color: string;
  highlightColor: string;
  strokeColor?: string;
  strokeWidth?: number;
  background?: { color: string; padding: number; borderRadius: number };
  position: { y: "top" | "center" | "bottom"; offsetPx: number };
  animateActiveWord: boolean;
  emojiOnKeywords: boolean;
  allCaps: boolean;
};

type AudioTrack = {
  id: string;
  label: string;                 // A1, A2 ... or "Voiceover", "Lyria — uplifting"
  kind: "music" | "voiceover" | "sfx" | "dialogue";
  assetId: string;
  from: number;
  durationInFrames: number;
  trimBefore: number;
  trimAfter: number;
  volume: number | VolumeCurve;
  muted: boolean;
  soloed: boolean;
  duckUnder?: string[];          // track IDs causing ducking
  duckLevel?: number;            // 0..1
  duckFadeMs?: number;
  state: "ready" | "loading" | "generating" | "failed";
  generationMeta?: GenerationMeta;
};

type VolumeCurve = {
  keyframes: { frame: number; value: number; easing?: Easing }[];
};

type GenerationMeta = {
  kind: "lyria" | "veo" | "imagen" | "gemini-tts" | "nano-banana";
  prompt?: string;
  jobId?: string;
  bpm?: number;
  density?: number;
  mood?: string;
};

type Marker = {
  id: string;
  frame: number;
  name: string;
  comment?: string;
  color: "red" | "orange" | "yellow" | "green" | "blue" | "purple" | "pink" | "gray";
  type: "comment" | "chapter" | "weblink";
  url?: string;
};

type RetentionOverlay = {
  enabled: boolean;
  predictedAt: number;
  samples: { frame: number; retention: number }[]; // 0..1 curve
  weakMoments: { from: number; to: number; reason: string }[];
};

type HeatmapOverlay = {
  enabled: boolean;
  samples: { frame: number; strength: number }[]; // -1 to 1
};

type Chapter = {
  id: string;
  frame: number;
  title: string;
  summary?: string;
};

type AssetRef = {
  id: string;
  kind: "video" | "audio" | "image" | "gif";
  uri: string;                   // file://, https://, gs://, seaweedfs://
  durationInFrames?: number;
  width?: number;
  height?: number;
  fps?: number;
  codec?: string;
  hasAudio?: boolean;
  audioChannels?: number;
  source: "upload" | "veo" | "pexels" | "lyria" | "imagen" | "gemini-tts" | "screen-record" | "sample";
  thumbnailUri?: string;
  geminiFileUri?: string;        // cached Gemini File API URI
};

type GenerationRecord = {
  id: string;
  jobId: string;
  kind: "veo" | "imagen" | "lyria" | "gemini-tts" | "nano-banana";
  prompt: string;
  status: "queued" | "running" | "done" | "failed" | "cancelled";
  startedAt: number;
  finishedAt?: number;
  progress?: number;
  resultAssetId?: string;
  cost?: number;
  error?: string;
};

type ChatTurn = {
  id: string;
  role: "user" | "assistant";
  content: string;               // markdown
  toolCalls?: ToolCall[];
  timestamp: number;
  parentTurnId?: string;         // for branching
};

type ToolCall = {
  id: string;
  name: string;                  // "trim_clip", "add_caption", etc.
  args: Record<string, unknown>;
  status: "running" | "done" | "failed";
  result?: unknown;
  error?: string;
  durationMs?: number;
};

type HistoryEntry = {
  id: string;
  timestamp: number;
  kind: "chat-turn" | "manual-edit" | "auto-snapshot";
  summary: string;
  causedByChatTurnId?: string;
  thumbnailFrame?: number;
  projectSnapshot: string;       // hash or path to snapshot file
};
```

**Why this shape:**

- `from + durationInFrames` matches Remotion's `<Sequence>` API 1:1 — zero impedance mismatch.
- `state` on clips lets the UI shimmer a placeholder while Veo cooks, then swap in the real clip with no schema change.
- `AssetRef` is dereferenced so timelines are small (clips just carry `assetId`), and SSE timeline deltas stay tight.
- `compositions[]` with multiple aspect ratios = one logical timeline, N export shapes.
- Volume keyframes are piecewise → compile to Remotion `volume={(f) => …}` closure at render.
- All times in frames internally; UI converts at edges via `framesToTimeLabel(frame, fps)`.
- Chat history embedded in project → exports cleanly with project bundle.

---

## 11. AI-First Patterns

### 11.1 The chat as primary UI

- Chat is always visible (or one keystroke away — Cmd+/).
- New project? Chat is the first thing focused (placeholder hint: "Try: Auto-edit a 60-sec hook").
- The chat owns intent. The timeline owns refinement. Don't make users do timeline gymnastics for tasks chat could do in one sentence.

### 11.2 Tool-call cards (the trust mechanism)

Every AI action surfaces as a tool-call card (§7.6). Non-negotiable. Users see:
- What tool ran (`trim_clip`)
- What inputs it used (`clipId, in, out`)
- What result it produced (`duration: 4s`)
- Whether it succeeded or failed
- Undo button

This is the Cursor pattern. It's what makes AI actions feel safe to accept.

### 11.3 Streaming chat

- Text streams character-by-character (or token-by-token).
- While streaming, the Send button becomes Stop. Cmd+. also stops.
- Tool calls render mid-stream as their containing `<ToolCallCard>` placeholder, status `running`, then update to `done`/`failed` when the backend reports.
- After streaming finishes, the timeline reflects ALL applied mutations.

### 11.4 Versioning ladder (Lovable-style)

- Every chat turn that mutates the timeline becomes a History entry.
- Version History drawer (P-11) shows the ladder.
- Revert from any past turn creates a new turn ("Reverted to before 'Make second clip funnier'"). Original forward branch preserved.
- This means **branching** chat-edit-trees are possible in v2 without redesigning the data model.

### 11.5 Suggested prompts

Suggested prompts appear as horizontal chip strip:

**Empty chat (new project):**
- `Auto-edit a 60-sec viral hook`
- `Find the funniest moment`
- `Add captions in viral style`
- `Generate b-roll for the intro`
- `What is this video about?`

**After auto-edit done:**
- `Make the second clip funnier`
- `Add more b-roll around minute 2`
- `Tighten the cuts`
- `Try a different opening hook`
- `Add background music`

**After captions added:**
- `Change caption style to MrBeast`
- `Add emojis to keywords`
- `Make captions bigger`

**Always available (context-agnostic):**
- `Generate a thumbnail`
- `Export as YouTube 1080p`
- `Show me the retention curve`

Prompts adapt to project state. They appear ABOVE composer, scrollable. Click fills composer.

### 11.6 Edit vs Ask mode toggle

Small chip toggle in composer:
- **Edit** (default) — AI can mutate timeline (`trim_clip`, `add_b_roll`, etc.).
- **Ask** — AI is read-only Q&A (`search_transcript`, `analyze_segment`). No timeline mutations. Useful for exploration ("what's the most controversial moment?").

Hard-fence at the backend: in Ask mode, only `search_*` and `analyze_*` tools are available.

### 11.7 Generation lifecycle (progressive fill)

The killer pattern. When auto-edit detects a slot needing Veo b-roll:

1. Backend kicks Veo job, returns immediately with a `placeholder` clip in the timeline.
2. Frontend renders placeholder clip with shimmer + "Generating Veo b-roll…" label.
3. Chat shows a Generation Card (§7.7).
4. Backend simultaneously kicks a Pexels search for a fallback.
5. Pexels returns first (~1s). Frontend swaps the clip in with a small "(stock)" badge.
6. Veo returns (~60-90s). Frontend swaps Pexels → Veo. Toast: "Veo b-roll ready".
7. User keeps editing the WHOLE TIME. Nothing blocked. The result "appears."

This is what makes FrameOS feel magical.

### 11.8 Diff-preview-then-accept (for risky AI edits)

For high-stakes mutations (auto-edit replacing entire timeline, deleting >5 clips), AI proposes via a Diff Preview card:

```
+----------------------------------------+
| 🔮 Proposed: auto-edit (4 clips)       |
|                                        |
| [thumbnail of new timeline]            |
|                                        |
| Will replace current timeline (3 clips)|
| Estimated duration: 1:24               |
|                                        |
| [Reject]  [Save current & accept]      |
| [Accept]                               |
+----------------------------------------+
```

For low-stakes mutations (single clip trim, marker add), no preview — just apply with Undo available.

**Threshold for preview:** modifies >3 clips OR removes >1 clip OR auto-edit pipeline.

### 11.9 Retention overlay live during auto-edit

While auto-edit runs, the retention curve OVER the ruler updates as Gemini scores segments. Visible-live-magic. Curve draws progressively left-to-right.

### 11.10 Multi-variant generation (auto-edit variations)

When user runs "Make 3 alternate viral hooks" or "Generate 4 angle clips", the result is a grid of clip cards in chat, each clickable to preview, with `[Apply this one]` button to set the active timeline.

Card layout:
```
+----------------+----------------+----------------+
| Variant 1      | Variant 2      | Variant 3      |
| [thumbnail]    | [thumbnail]    | [thumbnail]    |
| Score: 87/100  | Score: 82/100  | Score: 78/100  |
| 1:12 · 4 clips | 1:08 · 3 clips | 1:24 · 5 clips |
| [Preview]      | [Preview]      | [Preview]      |
| [Apply]        | [Apply]        | [Apply]        |
+----------------+----------------+----------------+
```

Score is OpusClip-style virality prediction (Gemini-emitted).

### 11.11 Chat slash commands (power users)

Type `/` in composer to surface a command menu:
- `/trim <clip> <in>-<out>` — direct tool call
- `/insert <asset>` — drop an asset at playhead
- `/generate broll <prompt>` — direct Veo
- `/generate music <mood>` — direct Lyria
- `/export <preset>` — quick export
- `/explain <clip>` — gemini explains the selected clip

Reduces "AI parsing overhead" for precise users.

---

## 12. Edge Cases & Things Most Editors Get Wrong

### 12.1 Project file management
- `.frameos` is a single JSON file. Assets are pointers (URI references), not bundled.
- **Autosave on every successful tool call** (every AI mutation is atomic). NOT a 20-min interval.
- Atomic rename pattern: write to `<id>.frameos.tmp`, fsync, rename to `<id>.frameos`.
- Rolling `.bak.1` through `.bak.5` for last 5 destructive ops.
- Crash recovery: `.tmp` file detection on launch → P-12 modal.

### 12.2 Import
- Drag-drop via Tauri `tauri://drag-drop` events (NOT web drop events — they're broken in Tauri).
- For files >100MB, route through native dialog instead (Tauri drag-drop is slow for large files on macOS).
- Supported formats: MP4, MOV, MKV, WebM (always); ProRes / HEVC / AV1 (best-effort).
- Unsupported codec → fall back to "transcoding for compatibility" with one ffmpeg call.
- ffprobe extracts metadata server-side on upload, feeds to Gemini for analysis.

### 12.3 Proxies
- **SKIP for hackathon.** Remotion Player downscales for the preview canvas; we don't need proxies until users edit 4K 60fps on the timeline directly.
- Backend caches Gemini File API URI (one-time upload per asset).

### 12.4 Undo granularity
- One chat turn = one undo.
- One mouse gesture = one undo on mouse-up.
- Auto-edit = one undo (the whole pipeline result).
- Soft cap 100 steps, evict by memory.
- Last 20 states survive app restart.

### 12.5 Keyboard customization
- Hackathon: hardcoded defaults.
- v2: Settings > Hotkeys with chord recorder + conflict detection.
- Never claim global OS shortcuts (`⌘Q`, `⌘W`, `⌘S`, `⌘N`, `⌘O`, `⌘Z`, `⌘Y`).
- Platform-correct modifier rendering (⌘ on Mac, Ctrl on Win/Linux).

### 12.6 Theming
- Dark default, Light + Auto options.
- Auto reads `prefers-color-scheme`.
- 6 accent presets, no color wheel.
- OKLCH for all color tokens.
- `prefers-contrast: more` triggers high-contrast palette.
- `prefers-reduced-motion: reduce` strips animations.
- Never use color alone for state (pair color with icon or label).

### 12.7 Performance budgets

| Interaction | Budget |
|---|---|
| Drag a clip | <16ms per frame (60fps) |
| Click play | <100ms |
| Zoom timeline | <100ms |
| Open project | <300ms (spinner if exceeds) |
| Chat response (text) | <1s first token |
| Tool call result | <5s (shimmer if exceeds) |
| Veo generation | 60–90s expected |
| Lyria first chunk | <500ms |
| Export | progress bar mandatory |

Timeline rendered to canvas (Remotion handles this) — virtualization is "free" for clips.
Asset list virtualized with `react-virtuoso` if >100 items.

### 12.8 Settings
- Dedicated page (not modal).
- Categories: Account / Editor / Audio / Video output / Hotkeys / AI / Integrations / About.
- Changes apply immediately (no Save/Cancel).

### 12.9 Confirmation dialogs
- Reversible action → toast with Undo (no dialog).
- Irreversible action → dialog.
- Delete project → typed-confirm (GitHub-style).
- Close with unsaved changes → "Save / Don't Save / Cancel" trio.
- Chat tool calls never trigger confirmations mid-stream — would kill flow.
- Esc closes every dialog.

### 12.10 Toasts
- Top-right, stack 3, queue rest.
- 2-8s duration depending on importance.
- Always `[×]` to dismiss manually.
- Optional CTA button on right.

### 12.11 Notification inbox
- Bell icon in status bar.
- Click → panel with last 20 notifications, persisted.
- Dot indicator for unread.

### 12.12 Command palette
- Cmdk by Paco Coursey via shadcn `<Command>`.
- Recent / Suggested / Actions / Navigation / Search sections.
- Up/Down/Enter/Esc keyboard nav.
- Transcript search debounced 400ms.

### 12.13 Timecode display
- SMPTE `HH:MM:SS:FF` non-drop-frame default.
- Click playhead label to toggle frames ↔ seconds.
- Drop-frame `HH:MM:SS;FF` not supported for hackathon (29.97/59.94 sources rare).

### 12.14 Aspect-ratio safe zones
- Toggleable overlay on preview.
- Default off, toggle in preview top-right.
- Configurable in Settings > Editor.

### 12.15 Toast timings (specific)

| Event | Type | Duration |
|---|---|---|
| Save success | toast | 2s |
| Clip deleted | toast with Undo | 6s |
| Auto-edit complete | toast with View | 5s |
| Veo done | toast | 5s |
| Lyria done | toast | 5s |
| Imagen done | toast | 5s |
| Export complete | toast with Show in Finder | 8s |
| Export failed | persistent banner | until dismissed |
| Gemini quota exceeded | persistent banner | until retry succeeds |
| Backend disconnected | persistent banner | until reconnect |
| Asset upload failed | toast with Retry | 8s |

### 12.16 Tauri-specific gotchas
- Use `tauri://drag-drop` event, NOT HTML5 drop. The web drop event is broken in Tauri 2 on macOS.
- File system access via `@tauri-apps/api/fs` not browser `File` API.
- For large files (>100MB), route through native `dialog.open()` because drag-drop streams slowly.
- Use Tauri menus for system menu bar (File / Edit / View / Window / Help).
- Window state (size, position, splitter widths) persists via Tauri local storage.

### 12.17 Remotion-specific gotchas
- Use `<Video>` from `@remotion/media` (not `<OffthreadVideo>` — new tag is faster).
- All async data must wrap `delayRender()` / `continueRender()` or render fails silently.
- Fonts must load before `continueRender` — use `@remotion/google-fonts`.
- Audio drift: pad audio to 1024-sample boundaries (AAC quirk).
- Lambda timeout 15min — split with `framesPerLambda`.
- HDR not supported — sRGB only.
- No real-time scrubbing of long sources without proxies (we accept this).

### 12.18 Cost transparency
- Surface Lambda render cost as it accrues (Render Queue card).
- Surface Veo / Imagen / Lyria call counts in Settings > AI.
- Never silently bill — there's no billing in hackathon, but the UI hooks need to exist.

### 12.19 Onboarding-without-overload
- ONE first-launch modal (3 cards, skippable).
- NO coachmarks / tooltips by default.
- NO in-app tour. The chat IS the tour.
- Sample project pre-loaded with chat history + analysis cache.

### 12.20 Things to avoid (learned from competitor user reviews)
- Credit-based pricing with no rollover → users hate.
- "Unlimited" tiers that are queue-throttled → universally hated.
- Auto-renewals + impossible cancellations → reputational poison.
- Charging on upload regardless of output → see Klap reviews.
- AI features behind separate credit pools → Descript / CapCut frustration.
- No accept/reject granularity → silent mutations destroy trust.
- B-roll/captions blocking faces → Klap fixed-position problem; we use face-detection-aware placement.
- Slow generation with no status → Pika "High Demand" rage.

---

## 13. Accessibility & Internationalization

### 13.1 Accessibility (a11y)

**Must-have:**
- Focus rings visible on all interactive elements (`focus-visible` ring, never `outline: none` without replacement).
- Hit target sizes ≥44×44pt for primary actions, 32×32 minimum for compact (timeline clip handles).
- `aria-label` on every icon-only button.
- Keyboard nav: tab order through chat → timeline → preview → assets. Space=play/pause, JKL scrub, arrows = frame step.
- `aria-live` region announces tool-call results: "Trimmed clip 2 to 4 seconds at position 0:12".
- Captions in exported video include WebVTT sidecar.

**Acknowledged tradeoff:** screen-reader timeline support is hard (spatial-temporal canvas). The chat is the accessible interface.

**Nice-to-have:**
- High-contrast theme (`prefers-contrast: more`).
- Reduced-motion handling (`prefers-reduced-motion: reduce`).
- Colorblind-friendly state pairings (color + icon, not color alone).

### 13.2 Internationalization (i18n)

- All strings externalized via `react-intl` or `i18next` from day 1.
- English only at ship; infrastructure ready for adding locales.
- `Intl.NumberFormat`, `Intl.DateTimeFormat` for all numeric and date formatting.
- RTL deferred (Tailwind has `dir-rtl` variants when needed).
- Timecode locale-aware (some locales use `,` decimal separator — not in timecodes, but in audio levels).

---

## 14. Out of Scope (see `NOT-DOING.md`)

For this hackathon, FrameOS explicitly does NOT include:

- Multicam sync / angle switching
- Camera stabilization (vidstab is unreliable)
- Sound FX library (curation eats time)
- Advanced audio mixing (multi-track ducking beyond one-knob, EQ, sidechain, noise reduction)
- Multi-platform export presets beyond basic ones
- Brand kits / templates (saved palettes, intros, lower-thirds)
- Collaboration / multi-cursor / CRDT editing
- Veo transitions between clips (90s latency = UX disaster)
- Review video / UAT comments workflow
- Auth / user accounts (single-user local mode)
- Database (Zustand client, in-process dict server)
- Helm charts (plain k8s yaml locked)
- Calling non-Gemini APIs from code (Gemini is the sponsor)
- Color grading depth (skip node graph, qualifier, power windows, gallery)
- Real-time scrubbing of 4K 60fps source (no proxy pipeline)
- HDR / 10-bit output (Remotion is sRGB only)
- Drop-frame timecode
- Customizable keybindings (v2)
- In-app tour / tooltips (chat IS the tour)
- Branching version history (data model supports it, UI doesn't ship until v2)
- Generation via cmd+K (redundant with chat)

---

## 15. Render-this Checklist for Claude Design

When generating UI from this spec, prioritize in this order:

1. **The Editor — Edit Mode (P-03)** — this is what 90% of demo time looks like. The 5-zone layout. Get this right first.
2. **The Timeline (§7.1)** — within the editor, the timeline is the centerpiece. Multi-track, scrubbable, draggable, with ruler + mini-map.
3. **The Chat Panel (§6.4.4)** — second-most-visible thing. With tool-call cards (§7.6) and generation cards (§7.7) rendered inline.
4. **The Splash / Launcher (P-00)** — first impression. Hero card + sample + recent list.
5. **The Inspector (§6.4.3)** — context-sensitive right panel.
6. **The Asset Browser (§6.4.1)** — hover-scrub clip thumbnails.
7. **The Command Palette (P-09)** — overlay.
8. **Color / Captions / Audio / Deliver modes (P-04 to P-07)** — layout swaps from Edit mode.
9. **Settings (P-08)** — dedicated page.
10. **Onboarding, generation gallery, version history, modals** — supporting pieces.

Render in **dark theme by default**. Use the OKLCH tokens from §3.1. Match the typography from §3.2 exactly. Apply the motion curves from §3.6.

**Aspect ratio for screens:** assume 1440×900 viewport for editor screens; 1280×720 minimum.

**One thing to remember:** FrameOS doesn't look like Premiere. It feels like Premiere, but with a chat panel that's clearly the front-and-center differentiator. Lean into the chat being prominent — don't relegate it to a sub-tab.

---

## 16. Appendix — Reference Inspiration Map

| Pattern in FrameOS | Cribbed from |
|---|---|
| 5-tab workspace switcher (Edit/Color/Captions/Audio/Deliver) | DaVinci Resolve's 7-page bottom bar (Media/Cut/Edit/Fusion/Color/Fairlight/Deliver) |
| 4-pane Edit layout (Asset / Preview / Inspector / Timeline) | Premiere Pro default workspace |
| Inspector that re-skins on selection | DaVinci Resolve Inspector |
| Hover-scrub on bin thumbnails | Premiere Pro Icon View |
| Source-tape strip for AI-returned clip candidates | DaVinci Resolve Cut page |
| Timeline overlays for AI annotations (retention, heatmap) | DaVinci Resolve "Boring Detector" overlay |
| Smart Insert / Append / Ripple Overwrite verbs | DaVinci Resolve Cut page "Smart Edits" |
| Dual-view (composition overview + zoomed work area) | DaVinci Resolve Cut page dual timeline |
| Lumetri-style color controls (primary wheels + tone + LUTs) | Premiere Pro Lumetri Color panel |
| Essential-Sound-style auto-ducking | Premiere Pro Essential Sound panel |
| Word-level animated captions | Submagic + Premiere 2026 Text panel |
| Caption style preset picker | Submagic |
| Virality score on auto-edit variants | OpusClip |
| Multi-variant grid for AI alternatives | Runway / Pika gallery |
| Transcript-as-companion (not the timeline) | Descript (but we keep the real timeline, unlike them) |
| JSON timeline as the source of truth | Remotion Editor Starter |
| Streaming chat + inline tool-call cards | Cursor / Claude Code |
| Versioning ladder with non-destructive revert | Lovable Versioning 2.0 |
| Draft vs Standard quality toggle | Luma Dream Machine |
| Cost-accrual ticker on long renders | Remotion Lambda `getRenderProgress.costs` |
| Cmd+K palette as secondary UI | Linear / Vercel / Raycast |
| First-launch modal (3 cards, skippable) | Notion onboarding |
| Empty states as onboarding nudges | Smashing Magazine empty-state patterns |
| Toast top-right with optional CTA + manual dismiss | Linear |

---

**End of spec.**

paste this whole file into Claude Design. it should be enough to generate every screen FrameOS needs. if anything's ambiguous, the answer is "do it like Premiere or Resolve, but with a chat panel that's clearly the differentiator".
