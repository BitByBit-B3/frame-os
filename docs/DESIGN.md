# FrameOS — design doc

> **stack:** Tauri 2 rust desktop + python fastapi backend in k8s (kind for local dev) + seaweedfs in-cluster storage + gemini / veo / imagen / lyria for the AI stack.
>
> **20-hour hackathon, 1.5 effective devs (one has a viva), gemini/google-sponsored judging, all four deliverables required: live demo + recorded video walkthrough + deployed product + code/README.**
>
> for what we are NOT building, see `NOT-DOING.md`.

---

## 1. the pitch (15 sec opener — say this verbatim)

> creators spend ~6 hours editing 10 minutes of finished video. existing AI tools either generate generic shorts or hand you a rough cut you still finish in Premiere. FrameOS is the first chat-iterate editor — you talk to it, it edits in real time, on a real timeline. desktop-native, container-native backend, powered entirely by Gemini's multimodal stack.

---

## 2. business angle (for the pitch / README — not the live demo)

**the problem**
- creators spend ~6 hrs editing 10 min of finished video. mass creators (youtube, tiktok, podcasts, courses) are bottlenecked on edit time, not ideation
- existing AI tools are split into two camps: (a) one-shot autopilot generic shorts (opusclip, submagic, vizard, klap) — no iteration, no real timeline; (b) rough-cut handoff to premiere (eddie ai) — you still finish in a real NLE
- nobody owns the chat-iterate-on-a-real-timeline lane

**the wedge**
- chat-first editor that semantically understands YOUR raw footage and rebuilds an editable timeline on demand
- gemini 3 + 1M-token long context + native multimodal is the technical unlock — competitors can't fake it with openai + whisper because they don't have the context window OR the native video reasoning

**why us / why now**
- all-in on gemini's full media stack. ONE api key = video understanding + veo (b-roll) + imagen/nano-banana (frames/thumbs) + lyria (music) + live api (voice). competitors stitch 3-4 vendors and burn integration tax
- veo 3.1 + lyria 3 + gemini 3 just shipped this quarter — the platform is newly real
- desktop-native + k8s backend = production architecture from day one, ready to scale, no browser tab tax

**market story**
- TAM: video creator software ~$3B today, growing 25%+
- wedge segment: solopreneur creators (podcasters, course creators, youtubers) — high pain, high frequency
- adjacent: agencies, internal marketing teams, e-comm product video, university lecture editing
- monetization hypothesis: freemium (30 min/mo free) → pro $20/mo (unlimited + veo gens) → team $200/mo (brand kits + SSO)
- defensibility moats: custom JSON timeline format (lock-in), accumulated correction data (fine-tune), tight gemini integration (vs chatgpt-wrapper competitors)

---

## 3. architecture

### 3.1 the whole stack

```mermaid
flowchart TB
  subgraph Desktop["Desktop app · Tauri 2 · native macOS / Windows / Linux binary"]
    subgraph Webview["Webview · Vite + React + Tailwind + shadcn"]
      Timeline["Timeline<br/>(Remotion)<br/>+ heatmap + retention"]
      Preview["Preview<br/>(Remotion Player)"]
      Chat["Chat<br/>(AI SDK v5 → backend /chat)"]
      Zustand[["Zustand store: project, timeline,<br/>analysis, jobs, chat"]]
    end
    subgraph RustCore["Rust core · Tauri commands"]
      FileIO["file I/O<br/>(.frameos project file)"]
      LocalDB["sqlite local cache<br/>(recent projects, settings)"]
      HTTPClient["reqwest HTTP client<br/>→ backend"]
      Native["native menus, notifications,<br/>file dialogs"]
    end
    Webview <-.-> RustCore
  end

  subgraph Cluster["k8s cluster · local = kind · prod = any managed k8s"]
    subgraph BackendPod["backend Deployment · python fastapi"]
      Endpoints["/assets · /analysis · /auto-edit<br/>/chat (SSE) · /tool/{name}<br/>/veo · /imagen · /lyria · /transcribe<br/>/export (ffmpeg) · /jobs/{id}"]
    end
    subgraph SeaweedfsPod["seaweedfs Deployment · S3-compatible storage"]
      Buckets[("assets · generated/{veo,imagen,lyria}<br/>exports")]
    end
    Secret[/"k8s Secret:<br/>GEMINI_API_KEY · GROQ_API_KEY · PEXELS_API_KEY"/]
    BackendPod -- signed URLs --> SeaweedfsPod
    Secret -. env vars .-> BackendPod
  end

  subgraph ExternalAPIs["External APIs · called only from backend, never from desktop"]
    Gemini["Gemini API · single AI Studio key<br/>2.5 Pro · 2.5 Flash · 3.1 Pro<br/>Veo 3.1 Fast · Imagen 4 Fast<br/>Nano Banana · Lyria 3 RealTime<br/>Live API (voice / TTS — stretch)"]
    Groq["Groq Whisper Large v3 Turbo<br/>(word-level captions)"]
    Pexels["Pexels Videos API<br/>(b-roll fallback)"]
  end

  Webview -- "HTTP + SSE + WebSocket (Lyria)" --> BackendPod
  RustCore -- reqwest --> BackendPod
  SeaweedfsPod -. signed URL stream .-> Webview
  BackendPod -- HTTPS --> Gemini
  BackendPod -- HTTPS --> Groq
  BackendPod -- HTTPS --> Pexels
```

### 3.2 desktop app (tauri 2)

**why tauri vs pure rust UI:**
- we still want to fork `designcombo/react-video-editor` for the 3-pane shell (saves ~6 hrs of UI from scratch)
- pure rust UI (iced, floem, slint, egui) means we throw away the fork and build a timeline from zero — bad math for 20 hrs
- tauri 2 = native binary, native menus, native file dialogs, single installer, but the UI is still react in a webview ykwim

**rust side (`desktop/src-tauri/src/`):**
- `main.rs` — tauri app entry, command registration
- `commands.rs` — tauri commands callable from JS (`open_file`, `save_project`, `get_recent_projects`, `set_backend_url`)
- `backend_client.rs` — reqwest wrapper for the backend HTTP API (optional — webview can also talk directly via fetch, but having a rust wrapper means we can do auth tokens, retries, secrets later)
- `local_cache.rs` — sqlite via `rusqlite` for recent projects + settings

**webview side (`desktop/src/`):**
- Vite + React + TypeScript
- Tailwind + shadcn (already in the designcombo fork)
- Zustand single store
- Remotion Player for preview
- Vercel AI SDK v5 + custom backend transport (calls `/chat` on backend)
- talks to backend via `fetch` directly OR via `invoke('backend_request', ...)` for things that need rust

**packaging:**
- dev: `cargo tauri dev` → opens the app, hot-reloads frontend
- ship: `cargo tauri build` → .dmg / .msi / .deb / .AppImage
- for hackathon demo: just dev mode is fine. ship a .dmg if we have time at hour 19+

### 3.3 backend service (python fastapi — LOCKED)

**why python fastapi:**
- best gemini SDK (`google-genai`) — official, full feature coverage, fast updates
- best video / ffmpeg ecosystem in python (`ffmpeg-python`, native bindings)
- pydantic for typed json schemas → gemini structured output is a single decorator
- fastapi is fast, async-native, easy to containerize
- tradeoff vs node hono: ~150MB container vs ~80MB — irrelevant for k8s

**single deployment for hackathon** (split into worker + api later)

**endpoints:**

```
POST /assets                       upload raw video, store in seaweedfs, register in db
                                   → returns { asset_id, signed_url, gemini_file_uri }

POST /analysis                     run Gemini 2.5 Pro multimodal analysis on an asset
                                   body: { asset_id, prompt? }
                                   → returns { segments[], retention_curve[], heatmap[],
                                               chapters[], transcript_index, virality_score }

POST /auto-edit                    run the killer-feature pipeline
                                   body: { asset_id, goal }
                                   → returns { timeline_json, analysis }
                                   → also kicks off async jobs (whisper, pexels, lyria, veo)
                                   → job ids returned in the response for client to poll

POST /chat                         streaming gemini chat with function calling
                                   SSE response
                                   body: { project_id, messages, timeline, asset_uris }
                                   → tool calls execute server-side, mutate timeline,
                                     stream updated timeline_delta back

POST /tool/{tool_name}             execute a single timeline tool call directly
                                   (trim / move / delete / insert / add_caption /
                                    add_b_roll / search_pexels / generate_b_roll /
                                    generate_music / change_audio_level / apply_filter)

POST /veo                          kick off Veo 3.1 Fast job
                                   body: { prompt, duration, reference_image_url? }
                                   → returns { job_id }

POST /imagen                       generate image (thumbnail, frame fill)
                                   body: { prompt, n }
                                   → returns { images[] }   (sync, ~3s)

WS   /lyria                        Lyria RealTime music streaming
                                   client sends mood/bpm/density steering
                                   server streams audio chunks back

POST /transcribe                   groq whisper word-level transcription
                                   body: { asset_id }
                                   → returns { words[] with timestamps }

POST /export                       render JSON timeline → MP4
                                   body: { timeline_json, format }
                                   → kicks off ffmpeg job
                                   → returns { job_id }

GET  /jobs/{id}                    poll job status
                                   → returns { status, progress, result_url? }
```

**file layout (`backend/app/`):**

```
app/
├── main.py                  fastapi app, lifespan, cors
├── api/
│   ├── assets.py
│   ├── analysis.py
│   ├── auto_edit.py
│   ├── chat.py
│   ├── tool.py
│   ├── veo.py
│   ├── imagen.py
│   ├── lyria.py
│   ├── transcribe.py
│   ├── export.py
│   └── jobs.py
├── core/
│   ├── gemini.py            google-genai client wrapper
│   ├── storage.py           seaweedfs client + signed URLs
│   ├── timeline.py          JSON timeline manipulation
│   ├── prompts.py           every Gemini prompt as a python string
│   ├── jobs.py              in-process job tracker (dict + asyncio.Task)
│   ├── ffmpeg.py            ffmpeg-python wrappers
│   └── settings.py          pydantic-settings, env vars
├── models/
│   ├── timeline.py          pydantic models for JSON timeline
│   ├── analysis.py
│   └── tools.py             tool call schemas
└── tests/
```

### 3.4 storage (seaweedfs in-cluster)

- **seaweedfs** runs as a single pod (`weed server -s3 -dir=/data`) in the kind cluster — master + volume + filer + s3 all in one process for hackathon simplicity (split into separate deployments later for prod scale)
- S3 API exposed on container port **8333** (NodePort **30333**) — backend uses `aiobotocore` / `boto3` pointed at `http://seaweedfs.frameos.svc.cluster.local:8333`
- S3 auth via seaweedfs's `identities.json` config (one access key + secret pair, loaded from a k8s ConfigMap, with credentials in the k8s Secret)
- bucket layout:
  - `assets/` — raw uploaded video
  - `generated/veo/` — veo b-roll
  - `generated/imagen/` — thumbnails, frame fills
  - `generated/lyria/` — music tracks
  - `exports/` — rendered MP4s
- signed URLs (15 min expiry) so the desktop can stream/download without going through the backend
- **why seaweedfs (not MinIO):** MinIO community edition was archived apr 2026 → maintenance mode, no new features, security fixes "as appropriate", and the only path forward is $96k/yr AIStor enterprise. seaweedfs is apache 2.0, production-validated (Kubeflow Pipelines replaced MinIO with seaweedfs in 2025), drop-in S3 API, no governance risk

### 3.5 k8s (kind locally, any managed k8s in prod)

**why k8s + kind:**
- matches prod from day 1 — same manifests apply to GKE / EKS / DOKS / wherever
- judges love container-native architecture at a google-sponsored event
- kind = "k8s in docker" — one command to spin up locally
- `skaffold` watches files, rebuilds the container, redeploys on change → live reload-ish dev experience

**file layout (`infra/`):**

```
infra/
├── kind-config.yaml              single-node kind cluster + nodePort mappings
├── k8s/
│   ├── namespace.yaml            namespace: frameos
│   ├── configmap.yaml            non-secret config
│   ├── secret.example.yaml       template; real secret is kubectl-applied locally
│   ├── backend-deployment.yaml
│   ├── backend-service.yaml      NodePort 30080
│   ├── seaweedfs-deployment.yaml
│   ├── seaweedfs-service.yaml        NodePort 30333 (S3 API → 8333)
│   ├── seaweedfs-pvc.yaml            persistent volume for /data
│   └── seaweedfs-identities.yaml     ConfigMap with S3 access identities
├── skaffold.yaml                 dev profile (live reload)
├── Dockerfile.backend            multi-stage python image
└── README.md                     "how to run locally" — copy-paste commands
```

**one-time local setup:**

```bash
brew install kind kubectl skaffold docker
kind create cluster --name frameos --config infra/kind-config.yaml
kubectl create namespace frameos
kubectl -n frameos create secret generic api-keys \
  --from-literal=GEMINI_API_KEY=$GEMINI_API_KEY \
  --from-literal=GROQ_API_KEY=$GROQ_API_KEY \
  --from-literal=PEXELS_API_KEY=$PEXELS_API_KEY
kubectl apply -f infra/k8s/

# day-to-day dev:
skaffold dev                      # in one terminal — backend live reload
cargo tauri dev                   # in another terminal — desktop app
```

**production deploy:**
- same `infra/k8s/` manifests → `kubectl apply -f` to any cluster
- swap `seaweedfs-deployment.yaml` for managed S3 / GCS in prod
- swap NodePort services for ClusterIP + Ingress in prod
- gemini key as actual k8s secret, not local-applied

### 3.6 external APIs

- **Gemini 2.5 Pro / Flash / 3.1 Pro** — video understanding + structured output. AI Studio key.
- **Veo 3.1 Fast** — b-roll generation. ~$0.10–0.15/sec, 30–90s latency, async job + polling.
- **Imagen 4 Fast** — thumbnails, frame fills. ~$0.02/img, ~3s.
- **Nano Banana (Gemini 2.5 Flash Image)** — character/brand-consistent multi-image generation.
- **Lyria 3 RealTime** — websocket music streaming with steering knobs (bpm, density, mood).
- **Groq Whisper Large v3 Turbo** — word-level captions. ~$0.04/hr audio, returns in ~5s for 5 min input.
- **Pexels Videos API** — b-roll fallback when veo is slow / queued. free, 200 req/hr.

**budget target: ~$30 total across the demo build.** mostly from veo (15–20 gens at $0.10–0.15/sec × 8 sec).

---

## 4. feature tier list

(canonical scope source — anything not listed here is in `NOT-DOING.md`)

### tier 1 — MUST SHIP (demo dies without these)

- [ ] project + asset upload flow (desktop → backend → seaweedfs + gemini file api)
- [ ] 3-pane editor UI (timeline + preview + chat) inside Tauri webview, forked from designcombo
- [ ] gemini ingestion: one big multimodal call → analysis JSON (transcript index, scenes, chapters, segments, retention curve, heatmap)
- [ ] **AUTO-EDIT pipeline**: chat prompt → editable JSON timeline → live Remotion preview (the killer feature)
- [ ] chat with gemini function calling, ≥6 tools: `trim`, `move`, `delete`, `insert`, `add_caption`, `add_b_roll`
- [ ] AI styled captions burned in (submagic-look, word-level via groq whisper)
- [ ] MP4 export via server-side ffmpeg
- [ ] 1–2 pre-bundled hero demo assets so the live demo can never fail
- [ ] full local dev loop working in kind (`skaffold dev` + `cargo tauri dev`)
- [ ] backend containerized + deployable to any k8s

### tier 2 — VISIBLE GEMINI MAGIC (the judge-wow)

- [ ] **veo 3.1 fast** b-roll gen (pre-staged hero clips + one "live wow" with spinner — the auto-edit pipeline secretly kicks veo while user does other things so the result "just appears")
- [ ] **lyria realtime** background music (websocket streaming = visible live magic)
- [ ] **imagen 4 fast / nano banana** thumbnail set (3–4 options, user picks)
- [ ] **auto voice over** — gemini drafts narration script for b-roll segments + gemini live api 24kHz PCM TTS reads it; inserts as a voiceover audio track in the timeline (or replaces user voiceover on flagged segments)
- [ ] **retention graph overlay** on timeline (gemini-predicted dropoff curve)
- [ ] **timeline heatmap** (strong/weak moments gradient — same gemini call as retention)
- [ ] **highlight intro generation** (auto-edit variation — 5s hook from best moments)
- [ ] **multi-scenario short-form** (auto-edit variation — "make 3 different angle clips")
- [ ] **section / chapter labelling** in timeline (gemini emits, youtube-style markers)
- [ ] **QnA over project content** (free — just a chat affordance)
- [ ] **semantic search** over project transcripts (free — just a search bar)

### tier 3 — STRETCH (only if tier 1+2 done by hour 14)

- [ ] color tone presets (CSS filters on preview)
- [ ] Live API voice control ("hey gemini, cut this") — separate from auto voice over above; this is user speaking to the editor
- [ ] one-knob "auto-level voice over music" (auto-duck music when voice is present)
- [ ] 4–5 hand-picked CSS/canvas transitions
- [ ] cross-platform installers (.dmg + .msi + .deb / .AppImage) via GitHub Actions release workflow

### CUT — see `NOT-DOING.md`

---

## 5. the auto-edit pipeline (the killer feature, end-to-end)

```mermaid
sequenceDiagram
  autonumber
  actor U as User (webview)
  participant T as Tauri Core
  participant B as FastAPI Backend
  participant G as Gemini
  participant W as Groq Whisper
  participant P as Pexels
  participant V as Veo 3.1 Fast
  participant L as Lyria RealTime
  participant M as SeaweedFS

  U->>B: POST /auto-edit { asset_id, goal }
  B->>G: 2.5 Pro multimodal call<br/>(video + goal + schema)
  G-->>B: { segments, retention, heatmap,<br/>chapters, b_roll_keywords, music_mood }
  B->>G: 2.5 Flash structured output<br/>(segments + goal + timeline schema)
  G-->>B: { timeline_json }
  B-->>U: { timeline, analysis, job_ids[] }
  U->>U: Render timeline in Remotion Player<br/>(placeholders for b-roll / music)
  U->>U: Overlay retention graph + heatmap

  par async background jobs (non-blocking)
    B->>W: Transcribe asset audio
    W-->>B: word-level timestamps
    B->>P: Search per b-roll keyword
    P-->>B: stock clip URLs
    B->>L: WebSocket: stream mood music
    L-->>B: audio chunks
    B->>V: Generate hero b-roll<br/>(only if a slot needs it)
    V-->>B: video URL (after 60-90s)
  end

  loop poll until each job done
    U->>B: GET /jobs/{id}
    B-->>U: { status, result_url? }
    U->>M: Stream generated asset
    U->>U: Swap placeholder<br/>(remotion re-renders)
  end

  Note over U,B: user iterates — chat or drag-and-drop
  U->>B: POST /chat "trim second clip to 4s"
  B->>G: Gemini function calling
  G-->>B: tool call: trim_clip(id, in, out)
  B->>B: mutate timeline server-side
  B-->>U: SSE: { timeline_delta }
  U->>U: Zustand update → Remotion re-renders

  U->>B: POST /export { timeline_json }
  B->>B: ffmpeg render
  B->>M: Store mp4
  M-->>U: signed URL → save via Tauri dialog
```

**wall-clock from upload to first editable preview: ~45-60 sec for a 5-min input.** that's the unfakeable miracle judges remember.

### 5.1 the same flow as numbered text (for the engineers building it)

```
1. desktop user clicks "Auto-Edit" button OR types prompt in chat
2. webview → tauri command OR direct fetch → backend POST /auto-edit
3. backend (fastapi):
   a. resolve asset → gemini file api URI (cached after first upload)
   b. ONE gemini 2.5 pro multimodal call
      input:  video file + user goal + strict JSON schema (pydantic)
      output: { scored_segments[], b_roll_keywords_per_segment[],
                music_mood, retention_curve[], heatmap[],
                chapters[], virality_score }
      (~20s wall, ~$0.05/min of input video)
   c. ONE gemini 2.5 flash structured-output call
      input:  segments + user goal + timeline schema
      output: editable JSON timeline
              (clips[], captions[], b_roll_slots[], music_slot)
      (~3s, ~$0.005)
   d. return { timeline, analysis, job_ids[] } to desktop
   e. fire async background tasks (asyncio.Task tracked in /jobs):
      - groq whisper for word-level caption alignment (~5s)
      - pexels searches for each b-roll keyword slot (~1s each)
      - lyria mood music gen via websocket (~30s)
      - OPTIONAL: 1-2 veo gens for hero b-roll slots (~60-90s)
4. desktop:
   a. renders timeline in Remotion Player IMMEDIATELY
      (b-roll/music slots show as placeholders with loading shimmer)
   b. overlays retention graph + heatmap on timeline
   c. polls GET /jobs/:id for each background task
   d. as jobs return → backend pushes URLs → frontend swaps placeholder →
      Remotion re-renders → user sees clips fill in live
5. user iterates:
   - drag clips directly in timeline (mouse — pure frontend)
   - chat: "trim the second clip to 4 seconds"
     → POST /chat (SSE) → gemini function call → POST /tool/trim_clip
     → timeline delta streamed back → zustand updates → remotion re-renders
   - chat: "swap the b-roll at 0:12 to something more energetic"
     → gemini calls search_pexels then insert_clip
   - chat: "find a funnier moment around minute 47"
     → gemini does re-scoring on existing analysis (no new video call)
6. export:
   - desktop → POST /export with timeline JSON
   - backend ffmpeg renders → seaweedfs → signed URL →
     desktop downloads OR tauri saves directly to file system
```

---

## 6. live demo script (90 sec)

| time | what's on screen | spoken |
|------|------------------|--------|
| 00:00–15 | desktop app launches, landing → editor opens, drag-drop hero video file | the 15-sec opener pitch from §1 |
| 00:15–30 | "gemini watching your footage..." progress bar, sidebar populates with transcript + chapters + retention curve | "gemini just watched the whole 20 minutes. it understood everything — code on the screen, faces, who said what, where energy dropped." |
| 00:30–50 | user types "make a 60-sec viral hook + 3 punchy clips with b-roll, captions, background music" → 4 timelines materialize, captions burn in, lyria music swells | "this is the auto-edit. one prompt, four editable timelines. and these are real timelines — i can drag, trim, refine anything." |
| 00:50–65 | user chats "second clip is weak, find a funnier moment around minute 12" → clip swaps, retention graph turns greener at that segment | "and because gemini holds the entire 20 minutes in context, i don't have to scrub. i just ask." |
| 00:65–80 | click "generate b-roll" on a slot → veo spinner (already pre-warmed in background) → cinematic clip appears | "and where i don't have footage, veo generates it. cinematic, synced audio, in seconds." |
| 00:80–90 | hit Export → progress bar → mp4 saved → open it briefly | "desktop-native, k8s backend, 20 hours of build with two devs and cursor. that's FrameOS." |

**safe-path rules during the live demo:**
- always demo with the pre-bundled hero asset (we know the prompts work on it)
- pre-stage veo gen during step 4 so it's already done when we "trigger" it in step 5
- have pexels fallback wired — if veo stalls or errors, swap silently
- always have one rehearsed recovery line for each step in case something breaks

---

## 7. 20-hour timebox (rough — assumes ~30 effective dev-hrs)

### hours 0-2 — scaffolding
- 0–0.5: `kind create cluster` + namespace + ApplyServer manifests + fastapi hello-world container deployed
- 0.5–1: tauri 2 init + vite + react + tailwind + shadcn skeleton in `desktop/`
- 1–1.5: skaffold.yaml live-reload working; backend NodePort accessible from host
- 1.5–2: tauri command → fetch backend → render response in webview (end-to-end ping)

### hours 2-8 — parallel tracks
**dev1 (frontend):**
- fork `designcombo/react-video-editor`, integrate into tauri webview, strip designcombo branding
- wire zustand store for project + timeline state
- get Remotion Player rendering a static JSON timeline

**dev2 (backend, when not in viva):**
- fastapi project, pydantic settings, env-driven config from k8s configmap + secret
- `/assets` upload → seaweedfs + gemini file api (cache gemini URI)
- pydantic models for the JSON timeline schema
- `google-genai` client wrapper in `core/gemini.py`
- prompt templates in `core/prompts.py`

### hours 8-13 — auto-edit pipeline end-to-end
- 8–10: gemini 2.5 pro multimodal analysis call with JSON schema; test against hero footage
- 10–11: gemini 2.5 flash structured-output timeline builder; emit JSON the frontend can render
- 11–12: chat panel + vercel ai sdk + custom transport that calls `/chat` on backend
- 12–13: ≥6 function-calling tools (trim, move, delete, insert, add_caption, add_b_roll); each mutates server-side timeline + streams delta to client

### hours 13-16 — gemini magic
- 13–14: veo 3.1 fast async pipeline (POST → job_id → poll → store result in seaweedfs → swap into timeline placeholder)
- 14–15: lyria realtime websocket — backend proxies to gemini, streams chunks to desktop
- 15–16: imagen thumbnail gen + retention graph overlay + heatmap overlay UI

### hours 16-18 — export + polish
- 16–17: server-side ffmpeg-python export endpoint → mp4 → seaweedfs → signed URL → desktop download via tauri save dialog
- 17–18: landing screen, recent projects list, pre-bundle hero demo assets in `samples/`

### hours 18-20 — demo + recording + cross-platform release
- 18–18.5: github actions workflow for tauri cross-build (mac + win + linux) → pushes installers to GH Releases (uses `tauri-apps/tauri-action`)
- 18.5–19: live-demo rehearsal, kill sharp edges, fix any one bug that breaks the safe path
- 19–20: record polished walkthrough video, final commit, README polish, push to remote, GH Release with three installers attached

### cuts cascade (apply IN THIS ORDER if we slip)

1. drop lyria realtime → use bundled royalty-free music + gemini picks mood from a 10-track set
2. drop retention graph + heatmap overlays → just chapters
3. drop multi-scenario auto-edit variations → just one default
4. drop imagen thumbnails → one default frame export
5. drop veo live wow → only pre-generated veo in the demo (no live spinner)
6. drop tauri packaging → ship `cargo tauri dev` mode only

### flags

- dev2's viva eats unknown hours. plan assumes ~12 hrs of dev2 time. if it's less, dev1 absorbs the chat-side work (hour 11–13 slips into 12–14)
- veo gen during us business hours can spike to 6 minutes — always have a pexels fallback wired
- gemini free tier won't cover veo/imagen/lyria → billing is already enabled per your answer, but double-check before the demo

---

## 8. file structure

```
frameos/
├── README.md                       (your vision — keep adding to it)
├── AGENTS.md                       (universal AI-agent rules — google style guides etc.)
├── CLAUDE.md                       (claude-specific addendum — skills, subagents)
├── docs/
│   ├── DESIGN.md                   (engineering / architecture — this file)
│   ├── NOT-DOING.md                (cuts — features we're NOT building this hackathon)
│   ├── PLAN.md                     (generated next — hour-by-hour tasks)
│   └── PRODUCT-DESIGN.md           (UI/UX brief — pastable into claude.ai/design)
├── desktop/                        Tauri 2 app
│   ├── src-tauri/
│   │   ├── src/
│   │   │   ├── main.rs
│   │   │   ├── commands.rs
│   │   │   ├── backend_client.rs
│   │   │   └── local_cache.rs
│   │   ├── Cargo.toml
│   │   └── tauri.conf.json
│   ├── src/                        webview
│   │   ├── App.tsx
│   │   ├── components/
│   │   │   ├── editor/
│   │   │   │   ├── timeline.tsx
│   │   │   │   ├── preview.tsx
│   │   │   │   ├── chat-panel.tsx
│   │   │   │   ├── retention-graph.tsx
│   │   │   │   ├── heatmap.tsx
│   │   │   │   └── tool-call-card.tsx
│   │   │   ├── upload-zone.tsx
│   │   │   └── ui/                 shadcn primitives
│   │   ├── stores/editor-store.ts  zustand
│   │   ├── lib/
│   │   │   ├── api.ts              backend HTTP client
│   │   │   ├── tauri.ts            tauri command wrappers
│   │   │   └── timeline-utils.ts
│   │   └── types/
│   │       ├── timeline.ts
│   │       ├── analysis.ts
│   │       └── tools.ts
│   ├── package.json
│   └── vite.config.ts
├── backend/                        fastapi service
│   ├── app/
│   │   ├── main.py
│   │   ├── api/
│   │   │   ├── assets.py
│   │   │   ├── analysis.py
│   │   │   ├── auto_edit.py
│   │   │   ├── chat.py
│   │   │   ├── tool.py
│   │   │   ├── veo.py
│   │   │   ├── imagen.py
│   │   │   ├── lyria.py
│   │   │   ├── transcribe.py
│   │   │   ├── export.py
│   │   │   └── jobs.py
│   │   ├── core/
│   │   │   ├── gemini.py
│   │   │   ├── storage.py
│   │   │   ├── timeline.py
│   │   │   ├── prompts.py
│   │   │   ├── jobs.py
│   │   │   ├── ffmpeg.py
│   │   │   └── settings.py
│   │   └── models/
│   │       ├── timeline.py
│   │       ├── analysis.py
│   │       └── tools.py
│   ├── tests/
│   ├── pyproject.toml
│   └── Dockerfile
├── infra/
│   ├── kind-config.yaml
│   ├── k8s/
│   │   ├── namespace.yaml
│   │   ├── configmap.yaml
│   │   ├── secret.example.yaml
│   │   ├── backend-deployment.yaml
│   │   ├── backend-service.yaml
│   │   ├── seaweedfs-deployment.yaml
│   │   ├── seaweedfs-service.yaml        NodePort 30333 (S3 API → 8333)
│   │   ├── seaweedfs-pvc.yaml            persistent volume for /data
│   │   └── seaweedfs-identities.yaml     ConfigMap with S3 access identities
│   ├── skaffold.yaml
│   ├── Dockerfile.backend          (or in backend/)
│   └── README.md                   one-page "how to run"
├── samples/
│   ├── hero-podcast.mp4
│   └── README.md                   demo footage + suggested prompts
└── .github/
    └── workflows/
        ├── backend-build.yml       lint + test + docker build for backend
        ├── desktop-ci.yml          lint + test on PR
        └── release.yml             tauri-action cross-build (mac + win + linux)
                                    → GH Releases on tag push
```

---

## 9. decisions log (signed off)

| decision | locked choice | notes |
|---|---|---|
| backend language | **python fastapi** | best gemini SDK + best video tooling, ~150MB container |
| desktop targets | **mac + windows + linux** | mac is the primary live-demo target; win + linux via `tauri-apps/tauri-action` in github actions |
| live demo packaging | **`cargo tauri dev` mode** | `.dmg` is a stretch (hour 18+); installers ship via gh actions release workflow if time permits |
| k8s manifests | **plain yaml** (no helm) | helm overkill for 20hrs; same manifests apply to any managed k8s in prod |
| prod target | **any managed k8s** | manifests are portable across GKE / EKS / DOKS — pick whatever's cheapest post-hackathon |
| storage | **SeaweedFS in-cluster** | swap for managed S3/GCS in prod by editing one deployment |
| coding standards | **Google style guides** (python, typescript) + **rustfmt + clippy** for rust + **shellcheck** for bash | see `AGENTS.md` / `CLAUDE.md` |
| agent / AI assistant config | **`AGENTS.md` is the canonical file**, `CLAUDE.md` references it + adds claude-specific bits | both at repo root |

## 10. handoff to PLAN.md

next step: run the `writing-plans` skill to generate `PLAN.md` with the hour-by-hour task list keyed to §7 above. PLAN.md will:
- list every concrete task with file paths and estimated minutes
- mark which task belongs to dev1 vs dev2 (dev2 has variable availability around the viva)
- include the exact verification commands per task (lint / test / smoke)
- reference the cuts cascade so if we slip, we know what drops first
