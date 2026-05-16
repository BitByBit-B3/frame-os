#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
INFRA_DIR="$(cd "$SCRIPT_DIR/.." && pwd)"

echo "applying k8s manifests..."
kubectl apply -f "$INFRA_DIR/k8s/"

echo "waiting for deployments to become ready..."
kubectl -n frameos rollout status deployment/seaweedfs --timeout=120s
kubectl -n frameos rollout status deployment/qdrant --timeout=120s
kubectl -n frameos rollout status deployment/backend --timeout=120s

echo
echo "ok: all services up:"
echo "    backend     http://localhost:30080"
echo "    seaweedfs   http://localhost:30888"
echo "    qdrant      http://localhost:30633"
