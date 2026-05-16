#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

echo "[1/4] cluster up"
bash "$SCRIPT_DIR/cluster-up.sh"

echo
echo "[2/4] secrets"
bash "$SCRIPT_DIR/secrets.sh"

echo
echo "[3/4] deploy manifests"
bash "$SCRIPT_DIR/deploy.sh"

echo
echo "[4/4] ollama models (optional)"
if command -v ollama >/dev/null 2>&1; then
  bash "$SCRIPT_DIR/pull-models.sh"
else
  echo "warning: ollama not installed; skipping model pull"
fi

echo
echo "ok: bootstrap complete. start the desktop with:"
echo "    cd apps/desktop && pnpm tauri dev"
