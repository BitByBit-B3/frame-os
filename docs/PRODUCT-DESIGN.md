# FrameOS — product design brief

> **what this is:** a self-contained product / UI / UX design brief for FrameOS. paste this into claude.ai/design (or any AI design tool — figma make, v0, lovable, etc.) to generate mockups, wireframes, or coded UI.
>
> **companion docs:** `docs/DESIGN.md` is the engineering / architecture spec. `docs/NOT-DOING.md` is the cuts list. this file is the **design language** — what the product *feels* like, looks like, behaves like.
>
> **expandable:** §13 is a slot-based future-features list. when something graduates out of `NOT-DOING.md`, append a new `### 13.X <feature>` block following the template at the end of §13. nothing else in this doc needs to change.

---

## 1. product in one sentence

FrameOS is a **chat-first, desktop-native AI video editor** powered by Gemini's multimodal stack. drop raw footage, talk to it, get an editable timeline in 60 seconds.

## 2. who it's for

**primary persona — the solopreneur creator.** podcaster, YouTuber, course creator, indie marketer. edits video weekly. has more ideas than editing hours. skill level: knows their tools but isn't a pro editor. bottlenecked on edit time.

**secondary** — small agencies, internal marketing teams, e-comm product video. same pain, slightly more polish expected.

## 3. design principles (non-negotiable)

1. **conversation is the killer interaction.** chat is co-equal to the timeline and preview. not a sidebar afterthought.
2. **editable, not "AI-generated".** every AI output is a real, mutable timeline you can drag, trim, rebuild. no black-box "regenerate from scratch".
3. **show the work.** when Gemini is analyzing or generating, show it visibly — progress bar, scrubbing animation on the timeline, "watching your footage..." status. AI should feel alive, not magic.
4. **desktop-native, not browser tab.** native menus, native file dialogs, native notifications, system-level keyboard shortcuts. looks like a tool, not a website.
5. **pre-bundle the magic.** Veo / Imagen / Lyria results take time. UI makes async feel intentional, not laggy. toast + spinner + "doing it in the background, keep editing" affordances.
6. **one canonical view.** no tabs, no panels to hide and show by default. timeline + preview + chat. always visible. modal overlays for one-off things.

## 4. visual identity

| token | value | notes |
|---|---|---|
| theme | **dark by default** (light toggle in settings — stretch) | every video editor is dark — don't fight it |
| primary accent | **electric violet** `#8B5CF6` (tailwind `violet-500`) | distinct from Adobe red, Final Cut orange, DaVinci pink |
| secondary accent | **mint** `#10B981` (`emerald-500`) | success, "go", strong moments on heatmap |
| warning | **amber** `#F59E0B` (`amber-500`) | weak moments on heatmap, generation-in-progress |
| destructive | **coral** `#F43F5E` (`rose-500`) | delete clip, abandon project |
| backgrounds | layered greys — `zinc-950` base → `zinc-900` panels → `zinc-800` cards | tight contrast steps so the eye reads structure |
| text | `zinc-50` primary, `zinc-400` secondary, `zinc-600` tertiary | |
| typography | **Inter** for UI, **JetBrains Mono** for transcripts / code / timestamps | |
| corner radius | `rounded-md` (6px) default, `rounded-xl` (12px) for cards | |
| shadows | subtle — `shadow-lg shadow-violet-500/10` on focused cards only | |
| motion | quick + restrained — 150ms ease-out for hover, 300ms for layout shifts, 600ms for AI reveal moments | |

## 5. layout (the 3-pane editor)

```mermaid
flowchart LR
  subgraph App["FrameOS · desktop window"]
    direction TB
    subgraph TopBar["top bar · 48px"]
      Brand["FrameOS"]
      Project["project name (editable)"]
      Actions["⌘S save · Export · Settings · Profile"]
    end
    subgraph Main["main · fills"]
      direction LR
      subgraph LeftPane["assets panel · 280px collapsible"]
        Assets["raw assets · drag-drop zone<br/>thumbnail grid<br/>+ Upload button"]
      end
      subgraph CenterPane["preview + timeline · fills"]
        Preview["video preview · 16:9 fluid"]
        Transport["⏯ scrub · timecode · zoom"]
        Timeline["multi-track timeline<br/>+ retention graph overlay<br/>+ heatmap overlay<br/>+ chapter markers"]
      end
      subgraph RightPane["chat · 380px resizable"]
        ChatHeader["Auto-Edit button · settings"]
        ChatMessages["messages w/ tool-call cards"]
        ChatInput["talk to Gemini... · ⌘↩ send"]
      end
    end
  end
```

**proportions on a 1440-wide window:**
- left pane: 280px (collapsible to icon strip)
- center pane: fills (~780px), preview ~440 tall, timeline ~280 tall
- right pane: 380px (resizable 320–520)
- top bar: 48px
- bottom status bar: 24px (optional, stretch)

## 6. key screens

### 6.1 empty state / landing

what the user sees on first launch before any project exists.

- big drop zone center-screen: *"drop a video, or pick a recent project"*
- recent projects grid below (empty on first launch with sample suggestions)
- "open sample podcast" / "open sample tutorial" pre-bundled CTAs
- bottom-right: "powered by Gemini" badge

### 6.2 project editor (the main view — 95% of user's time)

the 3-pane layout from §5. states to design:

- **fresh project, no auto-edit yet** — empty timeline, chat panel shows "ready" with starter suggestion chips
- **gemini analyzing** — top of preview shows "👁 watching your 23 min of footage..." progress
- **auto-edit complete** — timeline materializes, captions burn in left-to-right, retention + heatmap overlays fade up
- **clip selected** — clip highlighted on timeline, inspector overlay slides up from bottom with trim / move / zoom / color tools
- **chat with active tool-call** — message stream shows tool-call card ("✂ trim_clip(c3, 0:02, 0:08)") executing live, then result diff
- **veo generating** — toast bottom-right: "🎬 Veo is rendering B-roll for slot 3... (~45s)" with progress and a "swap to pexels" escape hatch
- **lyria streaming** — top-right music indicator pulsing, "🎵 composing live"
- **export modal** — "rendering MP4..." progress + cancel + open-in-finder

### 6.3 auto-edit dialog (the killer entry point)

invoked by the big "Auto-Edit" button at the top of the chat panel, or ⌘E.

- modal centered, 600 wide
- prompt textarea (5 lines), placeholder: *"what do you want? e.g. 'make a 60s viral hook + 3 punchy clips with B-roll, captions, background music'"*
- preset chips below the textarea: `podcast → 3 shorts` · `tutorial → chaptered course` · `vlog → polished YouTube short` · `highlight intro only`
- duration + format dropdowns
- "Run Auto-Edit" button → loading state inside button → modal closes when first preview ready

### 6.4 recent projects / project list

- grid of project cards with thumbnail (first frame of source asset)
- title + last-edited timestamp + duration
- right-click: rename, duplicate, archive, delete
- search bar top
- "new project" button bottom-right (FAB-style)

### 6.5 settings

- API keys (masked display + "test" button per provider — Gemini, Groq, Pexels)
- theme: dark / light / system (stretch)
- default export format / resolution / framerate
- storage location for raw assets + exports
- telemetry opt-in (default off)

## 7. component inventory

| component | purpose | states |
|---|---|---|
| `TimelineTrack` | one horizontal track (video / audio / captions / b-roll / music) | empty · with-clips · scrubbing |
| `TimelineClip` | a single clip block | default · selected · loading-placeholder · veo-pending |
| `Playhead` | the vertical scrub line | dragging · paused · playing |
| `RetentionGraph` | line overlay on timeline | strong (mint) → weak (amber) gradient |
| `Heatmap` | gradient backdrop on timeline | shows strong vs weak moments |
| `ChapterMarker` | YouTube-style marker on timeline | default · hover-with-label |
| `ChatMessage` | one user or assistant message | streaming · complete · with-toolcall · with-error |
| `ToolCallCard` | inline card showing a Gemini function call | pending · running · success · failed · expandable-diff |
| `AutoEditPresetChip` | quick-pick preset | default · selected |
| `AssetCard` | thumbnail in left panel | uploading · ready · analyzing · failed |
| `Toast` | bottom-right async progress | progress · success · error · with-cancel |
| `ProgressBar` | inline progress for any long op | determinate · indeterminate |
| `ExportModal` | render & save dialog | configuring · rendering · complete · failed |
| `Inspector` | per-clip property panel | shown when clip selected; tabs: Trim · Audio · Effects · Color (stretch) |
| `TransportBar` | play / pause / scrub / zoom | |
| `CommandPalette` | ⌘K spotlight | open · searching · with-results |

## 8. interaction patterns

### 8.1 auto-edit flow (the magic moment)

1. user clicks **Auto-Edit** or hits ⌘E or types a goal directly into chat
2. modal opens (if button-triggered) or runs inline (if chat-triggered)
3. user types goal, hits Run
4. modal closes; top of preview shows *"watching your 23 min of footage..."* progress
5. after ~20s: timeline materializes with placeholders; captions burn in left-to-right; retention graph fades up over 600ms
6. async jobs fill placeholders: Pexels b-roll first (~1s each, snap into place), then Lyria music (~30s, autoplay), then Veo b-roll (~60s, with toast progress)
7. user can scrub / drag / chat at any moment — all the async stuff is non-blocking

### 8.2 chat refinement

- user types *"trim the second clip to 4 seconds"* → message appears immediately
- streaming tokens render in real-time
- tool-call card appears inline: `[✂ trim_clip(c2, 0:02, 0:06)] running…`
- timeline updates live as tool executes → tool-call shows ✓ done with a one-line diff
- if it fails: tool-call shows ✗ with error + "retry" button

### 8.3 direct timeline editing (mouse — co-equal to chat)

- drag clip body to move
- drag clip edges to trim (in / out points)
- click clip to select → inspector appears
- right-click: cut · copy · paste · delete · *"ask gemini about this clip"*
- ⌘Z / ⌘⇧Z undo/redo (always works, even across AI actions)

### 8.4 export

- ⌘E or Export button
- modal: format (MP4 default), resolution, framerate
- progress bar (server-side ffmpeg)
- on done: "open file" + "show in finder" buttons

### 8.5 keyboard shortcuts (defaults — re-bindable in settings later)

| shortcut | action |
|---|---|
| `⌘O` | open project |
| `⌘N` | new project |
| `⌘S` | save project |
| `⌘E` | export MP4 |
| `⌘K` | command palette |
| `Space` | play / pause |
| `←` / `→` | seek 1 frame |
| `⇧←` / `⇧→` | seek 1 second |
| `J` / `K` / `L` | shuttle backward / pause / forward |
| `I` / `O` | set in / out point |
| `⌘↩` | send chat message |
| `⌘Z` / `⌘⇧Z` | undo / redo |
| `⌘B` | toggle assets panel |
| `⌘\` | toggle chat panel |

## 9. empty / loading / error states

every screen needs all three. must-design states:

| screen | empty | loading | error |
|---|---|---|---|
| landing | drop zone + recent-projects-empty illustration | (transient on app boot) | "couldn't load recent projects" + retry |
| editor — timeline | "drop video on the left or paste a URL" | "watching your footage..." progress | "Gemini can't parse this file (unsupported codec)" |
| editor — chat | starter suggestion chips (`try: 'make me 3 short clips'`) | "..." streaming dots | "Gemini timed out, retry?" |
| auto-edit modal | empty prompt + 4 preset chips | spinner overlay inside Run button | "auto-edit failed: <reason>" + retry |
| veo b-roll | placeholder rectangle with shimmer | "Veo rendering... (~45s)" | "Veo queue is slow — swap to Pexels?" with one-click swap |
| export | (immediate to modal) | rendering progress bar | "ffmpeg failed: <one line of stderr>" |

## 10. copy / voice

casual but precise. lowercase headings in long-form docs, sentence case in UI buttons.

example button labels:
- `Auto-Edit`
- `Generate B-roll`
- `Add Captions`
- `Export MP4`
- `Open in Finder`

avoid:
- ❌ "AI-Powered Video Editor!" (too markety)
- ❌ "Magic Edit ✨" (over-promising)
- ❌ "Smart Generate" (vague)

prefer:
- ✅ "Auto-Edit" (specific)
- ✅ "Gemini analyzed your footage" (named, accountable)
- ✅ "Generating B-roll with Veo..." (specific tool, specific action)

errors should be honest: *"Veo queue is slow today — we'll keep trying, or swap to Pexels stock?"* — not *"Something went wrong."*

## 11. accessibility (non-negotiable basics)

- color contrast: WCAG AA on all text (≥4.5:1)
- keyboard-only navigation must work — every action shortcut-accessible
- focus rings: visible 2px violet outline on every interactive element
- captions on the preview are screen-reader-friendly (`<track>` element)
- chat messages have ARIA labels
- timeline supports keyboard scrubbing
- no info conveyed by color alone (retention graph also has text labels on hover)

## 12. motion / animation principles

- **enter:** 300ms ease-out, fade + 8px slide-up
- **exit:** 150ms ease-in, fade only
- **tool-call appear:** 200ms slide-in from right of chat
- **timeline materialization on auto-edit complete:** staggered 100ms per clip, total ≤1s
- **caption burn-in:** word-by-word, ~80ms per word, mirrors the audio
- **retention graph fade-in:** 600ms ease-out, after timeline is settled
- **veo result swap into placeholder:** crossfade 400ms
- **avoid:** spinners with no estimate — always show a number or "~60s"
- **respect `prefers-reduced-motion`:** all transitions drop to ≤100ms or disable entirely

## 13. future expansion (post-hackathon — currently in NOT-DOING.md)

features we're NOT building this hackathon but the UI must be designed so they can drop in cleanly later. each one has a slot in the existing layout.

### 13.1 brand kits / templates
- new top-level entity: **Brand** (in a left sidebar above projects)
- holds: logo · primary/secondary colors · fonts · intros · outros · lower-thirds
- when a project picks a Brand, captions / titles / colors default to those tokens
- **UI slot:** new top-nav dropdown "Brand: <current>" next to Project name in the top bar

### 13.2 collaboration / multi-cursor
- co-editor presence: avatars in top bar (right side)
- live cursors on timeline (other users' playheads + selections)
- chat panel becomes per-thread, scoped to a clip or a whole project
- **UI slot:** avatars stack to the left of Actions in top bar; sidebar tab in chat panel

### 13.3 review / UAT comments
- "Review mode" toggle in top bar
- creates a shareable read-only link with comment-on-timeline UI
- comments anchored to timecodes
- **UI slot:** "Share for Review" button in the Actions group

### 13.4 multicam camera switching
- multiple video tracks expand to camera A / camera B / camera C lanes
- automatic switching driven by active-speaker detection (Gemini analysis)
- manual override per moment
- **UI slot:** timeline tracks already designed to be stackable — just add more video tracks

### 13.5 color grading
- new tab in Inspector: **Color**
- LUT picker + manual lift / gamma / gain wheels
- preview live in the canvas
- **UI slot:** Inspector already has tabs (Trim · Audio · Effects · **Color** ← add here)

### 13.6 advanced audio mixing
- new tab in Inspector: **Audio**
- per-track volume · ducking toggle · EQ · noise reduction
- visual waveform with selection-based fades
- **UI slot:** Inspector "Audio" tab

### 13.7 sound FX library
- new bottom panel (toggle-able): browse → drag onto timeline
- categorized: hits · transitions · ambient · risers
- **UI slot:** below timeline, expandable drawer

### 13.8 multi-platform export presets
- export modal gains a preset dropdown: TikTok vertical with safe zones · IG square · YouTube 16:9 with end-screen safe zone
- preview overlay shows safe zones on the timeline when a preset is selected
- **UI slot:** Export Modal gets a preset dropdown above the format selector

### 13.9 veo transitions between clips
- transition library panel (right of Sound FX) with Veo-generated options
- drop between clips → renders async in background
- **UI slot:** below timeline alongside the Sound FX drawer

### 13.10 Live API voice control
- mic button in top bar
- "hey Gemini, ..." wake phrase
- live transcription appears in chat
- **UI slot:** mic icon in the Actions group

### 13.11 export to Premiere / Resolve / FCP XML
- export modal gains format options: MP4 · XML for Premiere · FCPXML for FCP · OTIO for Resolve
- **UI slot:** Export Modal format dropdown

### 13.12 template for adding a new future-feature block

```
### 13.X <feature name>
- <one-paragraph what it is>
- <where it lives in the UI: component / panel / route>
- **UI slot:** <which existing primitive it attaches to, or what new primitive it introduces>
- (optional) <new state / interaction patterns it requires>
```

keep the rest of the doc stable. when a feature graduates from `docs/NOT-DOING.md` into something we're shipping, move its bullet from §13 into the relevant earlier section (component inventory, screens, interaction patterns) and leave a backwards-compatibility note in §13 saying "see §X".

## 14. reference inspirations (direction, not for copying)

- **CapCut Desktop** — chat-driven simplicity, clean dark theme
- **Linear** — keyboard-first feel, motion restraint
- **Cursor / Zed** — chat-panel-as-co-equal-citizen pattern
- **Descript** — inline transcript editing affordance
- **Figma** — snap-to + multi-select interaction quality
- **Arc Browser (RIP)** — confident use of color in a tool that's mostly grey

## 15. what this brief does NOT cover

- backend API contracts → see `docs/DESIGN.md` §3
- coding standards → see `AGENTS.md`
- which features are in vs out for hackathon → see `docs/NOT-DOING.md`
- the 20-hour build plan → see `docs/PLAN.md` (after sign-off)

---

## using this with claude.ai / v0 / figma make / lovable

paste this whole file as the system / context prompt. then ask:

- *"generate a high-fidelity wireframe of §6.2 in the violet + zinc palette from §4"*
- *"build a working React + Tailwind + shadcn prototype of §5 layout, with §7 components stubbed out"*
- *"produce 3 visual variants of the §6.3 auto-edit modal"*
- *"design the §13.1 brand kits slot — show where the dropdown appears in the §5 layout"*

the doc is intentionally redundant in places (§4 colors restated in §12, §6 screens reference §7 components by name) so each section can stand alone in a context window.
