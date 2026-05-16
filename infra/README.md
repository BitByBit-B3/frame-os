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

## prod handoff

same manifests apply to any managed k8s (GKE, EKS, DOKS). swap two things for prod:

1. `seaweedfs-*.yaml` → managed S3 / GCS / R2 (just change `S3_ENDPOINT_URL` in the ConfigMap + drop the SeaweedFS deployment)
2. `backend-service.yaml` → ClusterIP + Ingress instead of NodePort
