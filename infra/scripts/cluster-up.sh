#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
INFRA_DIR="$(cd "$SCRIPT_DIR/.." && pwd)"

if ! command -v kind >/dev/null 2>&1; then
  echo "error: kind not installed. run: brew install kind" >&2
  exit 1
fi

if ! command -v kubectl >/dev/null 2>&1; then
  echo "error: kubectl not installed. run: brew install kubectl" >&2
  exit 1
fi

if kind get clusters | grep -qx "frameos"; then
  echo "ok: kind cluster 'frameos' already exists"
else
  echo "creating kind cluster 'frameos'..."
  kind create cluster --config "$INFRA_DIR/kind-config.yaml"
fi

kubectl config use-context kind-frameos >/dev/null

if kubectl get namespace frameos >/dev/null 2>&1; then
  echo "ok: namespace 'frameos' exists"
else
  echo "creating namespace 'frameos'..."
  kubectl create namespace frameos
fi

echo
echo "ok: cluster ready. next:"
echo "    bazel run //infra:secrets"
echo "    bazel run //infra:dev"
