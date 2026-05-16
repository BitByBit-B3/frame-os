# DEMO.md

> the recorded-walkthrough script. read this aloud while screen-recording. ~3 min tops. casual, conversational. do not rush — the magic is the pipeline filling in live, let it breathe.
>
> if anything breaks mid-recording, jump to the **30-sec backup pitch** at the bottom and re-cut later.

---

## 0. before you hit record

- [ ] backend up — `kubectl -n frameos get pods` should show `backend` + `seaweedfs` running
- [ ] desktop window open and clean — `cd apps/desktop && pnpm tauri dev`
- [ ] `samples/` open in finder, ready to drag (`sintel-30s.mp4` is the hero — 30s clip, all three pipeline steps complete in ~45s on it)
- [ ] previous assets cleared OR you're cool with the assets list having scrollback (it persists across restarts via seaweedfs hydration)
- [ ] gemini key live in the k8s secret AND billing enabled — if you're cloud LLM-toggled and the key 401s, the timeline step fails silently and the asset gates forever
- [ ] toggle ProviderToggle (top header) to whichever LLM you want to demo — local stub works offline, gemini cloud is the wow
- [ ] zoom level on the desktop window comfortable for the recording resolution
- [ ] mic check, no notification banners, dnd on

---

## 1. elevator pitch (15 sec — say this verbatim while the app loads)

> yo so this is FrameOS — the AI native video editor. you drop a raw video and it just... edits itself. transcribes, indexes every frame, builds a real editable timeline, all on upload, in like a minute. then you chat with it to refine — "add captions", "trim the boring bit", "punch the second clip" — and it actually does it, on a real timeline, not some opusclip-style one-shot black box. desktop native, container backend, all gemini under the hood.

---

## 2. the walkthrough (in order — do not improvise)

### step 1 — open the app and drop a clip

**what to do:**
- show the Tauri window — empty assets panel on the left, empty preview in the middle, chat panel on the right
- drag `samples/sintel-30s.mp4` from finder into the dropzone

**what to say:**
> alright so this is the desktop app — tauri 2, native binary, ships as a dmg. left side is assets, middle is preview + timeline, right is chat. and the second i drop a clip in, three things kick off in parallel.

### step 2 — watch the pipeline badges fire

**what to do:**
- point at the three pipeline badges under the asset row — transcript, frames, timeline
- they go from idle → running (spinner) → ok (check) one by one
- this takes ~30-60s on a 30s clip — DO NOT skip ahead, let the camera see it

**what to say:**
> this is the magic. on upload — not on a button click, not after some "auto-edit" modal, just on upload — the backend fires three jobs in parallel.
>
> first, groq whisper transcribes the audio with word-level timestamps.
>
> second, ffmpeg pulls a frame every ten seconds and gemma 3 vision captions each one — those go into qdrant as embeddings, so the whole video is semantically searchable on both audio AND visuals.
>
> third, gemini 2.5 pro runs a multimodal pass on the entire video and emits a structured JSON timeline — clips, captions, b-roll slots, the whole edit. that's the auto-edit pipeline running silently in the background.

### step 3 — click the asset when it's ready

**what to do:**
- wait for the green check (status: ready) — the asset row becomes clickable
- click it
- the preview loads, the timeline below populates with real clip blocks, caption blocks, and a playhead

**what to say:**
> and there it is. the asset's gated until the timeline's actually built — no half-loaded state, no "click auto-edit and wait again", it just becomes clickable when it's done. one click and the timeline materializes. these are real editable blocks, not a thumbnail strip.

### step 4 — demo semantic search (the gemini multimodal flex)

**what to do:**
- in the search bar under the assets panel, type something visual that's in the clip — for sintel try `"dragon flying"` or `"snow"` or `"sword fight"`
- hit enter
- result list shows timestamped hits with score percentages — click one, the playhead jumps there

**what to say:**
> and because every frame got captioned by gemma 3 and every word transcribed by whisper, search works on both modalities. i can ask for "dragon flying" — no transcript ever said the word dragon, that's pure visual understanding from the frame embeddings — and it jumps me there. that's gemini's multimodal stack doing the work.

### step 5 — chat tool call: add a caption

**what to do:**
- click in the chat input (right panel)
- type: `add a caption at 5 seconds that says "the magic"`
- hit send
- watch the assistant message stream, then the tool call card render, then the timeline mutates live — new caption block appears

**what to say:**
> now chat. this isn't just q-and-a, it's tool calls — gemini decides what to do, the backend mutates the timeline, the frontend re-renders. so if i say "add a caption at five seconds that says the magic" — it calls the add_caption tool, the timeline updates server-side, and remotion re-renders the preview. real mutations on a real timeline. that's the chat-iterate-on-a-real-timeline lane nobody else owns.

### step 5.5 — flip on crew mode (the bonus reveal)

**what to do:**
- click the **Crew** button in the chat header (left of where the auto-edit button used to be) — it lights up violet
- type: `trim the boring intro and add three captions on the action beats`
- hit send
- watch THREE agent cards stream in sequence — planner (brain icon) decomposes the goal, editor (scissors) executes timeline mutations, captioner (type icon) writes the lines
- each card streams its own thinking deltas live, then collapses to a summary when done

**what to say:**
> and one more thing — there's a crew mode. flip this on and instead of one chat agent, you get a multi-agent pipeline. a planner reasons about your goal, decomposes it into sub-steps, then dispatches to specialists — an editor agent for timeline mutations, a captioner agent for copy. each one streams its own thinking in real time. it's the same tool-call backend underneath, just orchestrated. that's the agentic angle without dragging in a heavy framework like crewai — pure gemini all the way down.

### step 6 — toggle the LLM provider (optional but sells the architecture)

**what to do:**
- top header has a ProviderToggle — flip between cloud (gemini) and local (stub / ollama)
- ask the chat the same thing under both

**what to say:**
> and the LLM's swappable — i can run this on cloud gemini for the full multimodal magic, or fall back to a local model when i'm offline or want zero latency. the tool call schema is the same either way. that's the container-native backend paying off — model is just a config flag.

### step 7 — export MP4

**what to do:**
- click the **Export MP4** button in the top right
- spinner spins ~5-15s depending on clip length
- the green banner drops in with duration / clip count / caption count / file size
- the file downloads via the browser save dialog automatically
- optional flex: open the downloaded mp4 in quicktime briefly to show the captions are burned in

**what to say:**
> and export. server-side ffmpeg burns the captions in, renders the timeline to mp4, signs a url, the desktop pulls it. that's the loop — drop a video, watch it edit itself, refine with chat, ship the mp4. desktop native, k8s backend, all gemini, twenty hours of build.

---

## 3. judging criteria hooks (sprinkle these naturally — do not list them)

- **multimodal gemini / gemma 3** — say it when the frames step lights up in step 2 AND when search returns visual hits in step 4
- **local-or-cloud LLM** — step 6, the ProviderToggle
- **semantic search over transcript + frames** — step 4
- **real timeline mutations via tool calls** — step 5
- **MP4 burn-in via server-side ffmpeg** — step 7

if you only have time for one wow, do **step 4 (semantic search "dragon flying")** — it's the most visceral "oh shit gemini actually watched this" moment.

---

## 4. do NOT click these (known half-baked)

- **dropping a clip larger than ~50MB** — the gemini file api upload + multimodal pass starts getting slow + cost spikes. stick to the bundled samples or anything under ~60s.
- **dropping a file that isn't a video** — dropzone accepts `video/*` but if the user finder-drags a `.mov` with weird codec, the ffmpeg frame extraction can hang. stick to `.mp4` h.264 on the demo.
- **refreshing the asset URLs mid-pipeline** — the little refresh icon top-right of assets panel. it works but it's noisy on camera. only use if a signed url 403s.
- **toggling the LLM mid-tool-call** — finish whatever chat turn is in flight first or the response will land in the wrong provider's transport.
- **toggling crew mode mid-stream** — same reason. wait for the current crew run to fully finish (all agent cards collapsed) before flipping the button or you get a half-orphaned card.

---

## 5. the 30-sec backup pitch (if everything breaks live)

if the backend's dead, gemini key is rate-limited, or the desktop won't launch — flip to local stub mode and run this against the stubbed responses. everything still demos, just without the live gemini magic.

**say this:**
> so FrameOS is the AI native video editor — you drop raw footage, it transcribes, indexes every frame, and builds an editable timeline automatically. then you chat with it to refine — "add a caption", "trim the boring bit" — and it actually mutates the timeline via tool calls. desktop native via tauri, python fastapi backend in k8s, all gemini for the multimodal stack, with a local LLM fallback. export to mp4 with burnt-in captions. twenty hours, two devs, here's the code.

show the github link. cut.

---

## 6. one-liner for the submission form

> FrameOS — chat-first AI video editor. drop a clip, gemini transcribes + frame-indexes + builds an editable timeline automatically. refine with chat tool calls. export mp4. tauri 2 desktop + python fastapi in k8s + the full gemini multimodal stack.

---

## 7. if the recording goes long

target cut points (in priority order if you need to trim):
1. drop step 6 (provider toggle) — saves ~20s, costs you one architecture point
2. compress step 4 to one search query instead of two
3. skip the quicktime-open at the end of step 7
4. skip the elevator pitch and let the visuals do the talking (only if you're confident the video has captions)
