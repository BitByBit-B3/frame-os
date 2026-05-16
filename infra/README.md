# infra/

local k8s for FrameOS development. matches prod from day one — same manifests apply to any managed k8s.

## prerequisites

- docker desktop running
- `brew install kind kubectl skaffold` (or apt-get on linux)
- `brew install rustup uv pnpm` for the build tools

## one-time setup

```bash
# from repo root
kind create cluster --config infra/kind-config.yaml
kubectl create namespace frameos

# load real API keys into a k8s Secret
kubectl -n frameos create secret generic api-keys \
  --from-literal=GEMINI_API_KEY=$GEMINI_API_KEY \
  --from-literal=GROQ_API_KEY=$GROQ_API_KEY \
  --from-literal=PEXELS_API_KEY=$PEXELS_API_KEY \
  --from-literal=S3_ACCESS_KEY=frameos \
  --from-literal=S3_SECRET_KEY=frameoslocalkey
```

> if you only want to play with the hello-world `/health` endpoint, the Secret can stay empty (the keys are read but not required at startup).

## day-to-day

```bash
# terminal 1 — backend live-reload (build + apply manifests + watch)
cd infra && skaffold dev

# terminal 2 — desktop app
cd apps/desktop && pnpm tauri dev

# terminal 3 — backend logs
kubectl -n frameos logs -f deploy/backend

# inspect SeaweedFS filer UI (file browser)
open http://localhost:30888

# direct backend hit (verifies kind port-mapping)
curl http://localhost:30080/health
```

## ports

| host port | maps to | service |
|---|---|---|
| 30080 | NodePort 30080 → backend:8080 | FastAPI backend |
| 30333 | NodePort 30333 → seaweedfs:8333 | SeaweedFS S3 API |
| 30888 | NodePort 30888 → seaweedfs:8888 | SeaweedFS filer UI (debug) |

## teardown

```bash
kind delete cluster --name frameos
```

## local LLM setup (Ollama on host — for the "Local" provider toggle)

`Local` provider in the UI talks to Ollama running natively on your mac (or linux host). running it on the HOST instead of in a kind pod is what gives us Metal GPU acceleration on Apple Silicon — 5-10× faster than CPU-in-container.

### one-time setup

```bash
# 1. install ollama natively
brew install ollama                                         # mac
curl -fsSL https://ollama.com/install.sh | sh               # linux

# 2. configure it to listen on all interfaces so kind pods can reach it
#    (default binds to 127.0.0.1 which kind containers can't see)
launchctl setenv OLLAMA_HOST 0.0.0.0:11434                  # mac, persistent
# or for one session: OLLAMA_HOST=0.0.0.0:11434 ollama serve

# 3. start the service
brew services start ollama                                  # mac
# or just: ollama serve                                     # foreground

# 4. pull the default small-model bundle (~3.6GB total)
ollama pull gemma2:2b              # text reasoning, ~1.6GB
ollama pull moondream              # multimodal frame analysis, ~1.7GB
ollama pull nomic-embed-text       # embeddings, ~300MB
```

### verify the backend can reach it

```bash
kubectl -n frameos run ollama-test --rm -it --image=curlimages/curl --restart=Never -- \
  curl -s http://ollama-host:11434/api/tags
# should return JSON listing your pulled models
```

if the request hangs or returns connection refused, Ollama isn't listening on `0.0.0.0` — re-check step 2.

### how the networking works

```
[ desktop UI ] ── X-LLM-Provider: local ──> [ kind pod: backend ]
                                                    │
                                                    ▼
                                            ollama-host:11434
                                            (ExternalName Service)
                                                    │
                                                    ▼
                                       host.docker.internal:11434
                                            (Docker Desktop magic)
                                                    │
                                                    ▼
                                           mac host: ollama serve
                                              (Metal GPU)
```

### upgrade to bigger models later

models are configurable via the ConfigMap (no code changes):

```bash
kubectl -n frameos edit configmap backend-config
# change OLLAMA_TEXT_MODEL to "gemma2:9b" etc, then:
ollama pull gemma2:9b
ollama pull llama3.2-vision:11b
kubectl -n frameos rollout restart deploy/backend
```

eventually we'll expose this as a setting in the desktop UI.

### linux prod (no host passthrough)

on a linux server there's no Docker Desktop. swap `ollama-host-service.yaml` for an in-cluster Ollama Deployment + ClusterIP Service named `ollama-host` (so the backend's `OLLAMA_URL` env doesn't have to change). add `nvidia.com/gpu: 1` to the pod spec for GPU.

---

## prod handoff

same manifests apply to any managed k8s (GKE, EKS, DOKS). swap two things for prod:

1. `seaweedfs-*.yaml` → managed S3 / GCS / R2 (just change `S3_ENDPOINT_URL` in the ConfigMap + drop the SeaweedFS deployment)
2. `backend-service.yaml` → ClusterIP + Ingress instead of NodePort
3. `ollama-host-service.yaml` → in-cluster Ollama Deployment + ClusterIP Service
