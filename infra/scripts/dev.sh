#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
INFRA_DIR="$(cd "$SCRIPT_DIR/.." && pwd)"

if ! command -v skaffold >/dev/null 2>&1; then
  echo "error: skaffold not installed. run: brew install skaffold" >&2
  exit 1
fi

cd "$INFRA_DIR"
exec skaffold dev
