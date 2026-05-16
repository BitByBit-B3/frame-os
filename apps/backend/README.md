# apps/backend

python 3.12 + fastapi backend for FrameOS. orchestrates Gemini calls (analysis, auto-edit, chat with tool calls), media gen (Veo, Imagen, Lyria), captions (Groq Whisper), b-roll fallback (Pexels), and MP4 export (ffmpeg). stores all media in SeaweedFS via the S3 API.

## local dev

most of the time you run this inside the kind cluster via skaffold. for quick iteration without the cluster:

```bash
# from this directory
uv sync
uv run uvicorn app.main:app --reload --port 8080
```

then `curl http://localhost:8080/health`.

## in the cluster

see `infra/README.md` — `skaffold dev` builds the container, pushes it to the kind cluster, and redeploys on save.

## structure

```
app/
├── main.py           fastapi entry, lifespan, middleware, router wiring
├── api/              one router file per concern
├── core/             gemini wrapper, storage client, prompts, settings
└── models/           pydantic schemas (timeline, analysis, tools)
tests/                pytest tests
```
