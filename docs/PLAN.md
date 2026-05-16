# PLAN.md

> shipped-state snapshot. read this first on a fresh checkout — it tells you what's done, what's deployed, and what's left before recording the walkthrough.

last updated: 2026-05-16

---

## tl;dr

the entire hackathon MVP is shipped, tested, and pushed to `main`. backend is deployed in kind, all 14 e2e tests pass, /crew flow verified end-to-end with real tool calls. **all that's left is the actual recording**.

---

## the stack as it actually runs right now

- **desktop:** tauri 2 + vite + react + tailwind + zustand + remotion player — `apps/desktop/`
- **backend:** python 3.12 + fastapi + pydantic v2 + structlog + faster-whisper + ffmpeg-python + qdrant-client + ollama-python + google-genai — `apps/backend/`
- **infra:** kind + skaffold + plain k8s yaml — `infra/`
- **storage:** seaweedfs (s3-compatible), pre-signed urls rewritten to `localhost:30333` for the desktop
- **vector db:** qdrant (transcript segments + frame captions as embeddings)
- **embeddings:** nomic-embed-text via ollama on host mac (externalname service to `host.docker.internal:11434`)
- **transcription:** faster-whisper in the backend container, word-level timestamps
- **frame captions:** ffmpeg pulls one frame every N seconds, gemma 3 vision captions each
- **timeline build:** gemini 2.5 pro multimodal pass on the whole video → structured json timeline
- **chat:** SSE streaming, gemini cloud OR local llama 3.2 (toggle via `X-LLM-Provider` header)
- **crew mode:** planner + editor + captioner agents, SSE streaming each role's thinking + tool calls
- **export:** server-side ffmpeg burns captions in, signs the mp4 url, desktop downloads

---

## endpoints (from `curl localhost:30080/openapi.json`)

```
/                      info
/health                ok / not-ok
/providers             which LLM backends are available + their models
/assets   POST         multipart upload → asset_id + signed_url
/assets   GET          list registered assets (hydrated from seaweedfs on startup)
/assets/{id}  DELETE   remove from registry
/index    POST         transcript-only (fast) OR transcript + frames (slow) into qdrant
/search   POST         semantic search over transcript + frames
/transcribe POST       whisper-only on an asset
/analysis POST         multimodal analysis (no timeline build)
/auto-edit POST        full analysis + timeline build
/chat     POST SSE     single-agent chat with tool calls (trim/delete/caption)
/crew     POST SSE     multi-agent crew (planner → editor → captioner) with tool calls
/export   POST         ffmpeg render → signed mp4 url
```

---

## what's done (closed task list)

scaffolding + infra:
- [x] backend FastAPI + Dockerfile + `/health`
- [x] kind config + skaffold + k8s manifests
- [x] desktop tauri 2 + vite + react + tailwind + M3 dark theme tokens
- [x] desktop ↔ backend hello-world

backend features:
- [x] seaweedfs client + `/assets` upload
- [x] gemini wrapper + prompts + `/analysis` + `/auto-edit`
- [x] faster-whisper transcription
- [x] ffmpeg + gemma 3 vision frame captioning
- [x] qdrant indexing + `/search`
- [x] `/export` ffmpeg pipeline with subtitle burn-in
- [x] pluggable LLM provider (gemini cloud + local ollama) via `X-LLM-Provider` header
- [x] asset hydration from seaweedfs on startup (survives backend restart)
- [x] qdrant 1.18 API migration (`.query_points()` not `.search()`)
- [x] /providers defensive against missing GEMINI_API_KEY
- [x] /chat SSE with tool-call grammar
- [x] /crew SSE with planner + editor + captioner roles

frontend features:
- [x] 3-pane editor shell with zustand state
- [x] assets panel with dropzone + pipeline-state badges (upload / transcript / frames / timeline)
- [x] asset gated until full preprocessing pipeline completes (no half-loaded state)
- [x] timeline renderer with real clip blocks + captions + b-roll + music + playhead
- [x] remotion player with `frameupdate` event → playhead sync
- [x] chat panel with streaming + tool-call cards + provider badge
- [x] crew toggle in chat header — flips between single-agent /chat and multi-agent /crew
- [x] agent cards render with role-specific lucide icons (brain / scissors / type)
- [x] search panel with timestamped hits
- [x] export banner with duration / clip count / caption count / file size + download button
- [x] provider toggle in header (gemini cloud ↔ local)

polish:
- [x] icons regenerated transparent-bg, all 47 PNG sizes + icns + ico (RGBA verified)
- [x] hero samples bundled (`samples/bigbuck-1mb.mp4`, `samples/sintel-30s.mp4`)
- [x] DEMO.md walkthrough script with 7 steps + judging hooks + backup pitch
- [x] killed the auto-edit button + modal (was redundant with on-upload pipeline)

testing:
- [x] backend pytest passing
- [x] backend ruff clean
- [x] desktop tsc clean
- [x] playwright e2e suite — **14/14 passing in ~24s**
  - UI smoke (page load / provider toggle / search panel / crew toggle x2)
  - backend endpoints (/health /providers /assets POST /auto-edit /export /chat SSE /crew SSE /search)
  - end-to-end UI flow (click ready asset → timeline appears)

verification commands (re-run on the fresh checkout to confirm parity):

```bash
cd apps/backend && uv run ruff check . && uv run pytest -x
cd apps/desktop && pnpm exec tsc --noEmit && pnpm exec playwright test --reporter=line
```

---

## what's NOT done (and why that's fine)

- **record the actual walkthrough video** — `docs/DEMO.md` is the script. read it aloud while screen-recording. ~3 min target.
- **real `crewai` pypi library swap-in** — we built a crewai-style orchestration on our existing LLM provider abstraction instead. real `crewai` would drag in `openai` as a transitive dep which violates the gemini-only rule in CLAUDE.md. functionally equivalent UX (three labeled agents thinking live), no framework drag. swap-in is ~30min if a judge specifically wants the framework on the badge.
- **android/ios builds** — icons exist for both platforms but we never built. desktop is the demo target.
- **production deploy** — kind locally is the demo target. helm-less k8s yaml is portable to any cluster but we never pushed to one.
- **post-hackathon features** — see `docs/NOT-DOING.md` for the explicit cuts list.

---

## picking up on a new computer

```bash
# 1. prerequisites (macOS)
brew install kind kubectl skaffold docker rustup uv pnpm
rustup default stable

# 2. clone + cluster
git clone git@github.com:prdai/frameos.git
cd frameos
kind create cluster --name frameos --config infra/kind-config.yaml
kubectl create namespace frameos

# 3. secrets (replace with your real keys)
kubectl -n frameos create secret generic api-keys \
  --from-literal=GEMINI_API_KEY=$GEMINI_API_KEY \
  --from-literal=GROQ_API_KEY=$GROQ_API_KEY

# 4. ollama on host (for the local-LLM toggle)
brew install ollama
OLLAMA_HOST=0.0.0.0:11434 ollama serve &
ollama pull llama3.2:3b
ollama pull gemma3:4b
ollama pull nomic-embed-text

# 5. apply manifests + deploy backend
kubectl apply -f infra/k8s/
cd infra && skaffold run && cd ..

# 6. desktop deps + launch
cd apps/desktop && pnpm install && pnpm tauri dev
```

if the existing assets in seaweedfs hydrate on startup, the asset list will pre-populate. otherwise drop a sample from `samples/` to upload fresh.

---

## known papercuts (camera-day landmines)

read `docs/DEMO.md` section 4 for the full "do NOT click these" list. quick highlights:

- don't drop a clip >50MB on camera — gemini file api gets slow + cost spikes
- don't toggle LLM mid-tool-call — finish whatever turn is in flight first
- don't toggle crew mode mid-stream — wait for current crew run to finish
- don't refresh asset URLs mid-pipeline (noisy on camera; only if a signed url 403s)
- don't drop non-.mp4 — ffmpeg frame extraction can hang on weird codecs

---

## one-liner for the submission form

> FrameOS — chat-first AI video editor. drop a clip, gemini transcribes + frame-indexes + builds an editable timeline automatically. refine with chat tool calls (or crew mode for multi-agent orchestration). export mp4. tauri 2 desktop + python fastapi in k8s + the full gemini multimodal stack.
