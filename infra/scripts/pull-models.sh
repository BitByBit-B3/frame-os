#!/usr/bin/env bash
set -euo pipefail

if ! command -v ollama >/dev/null 2>&1; then
  echo "error: ollama not installed. run: brew install ollama" >&2
  echo "       then: launchctl setenv OLLAMA_HOST 0.0.0.0:11434 && brew services start ollama" >&2
  exit 1
fi

if ! curl -fsS http://localhost:11434/api/tags >/dev/null 2>&1; then
  echo "error: ollama not responding on http://localhost:11434" >&2
  echo "       start it with: brew services start ollama" >&2
  exit 1
fi

MODELS=(
  "gemma2:2b"
  "moondream"
  "nomic-embed-text"
)

for model in "${MODELS[@]}"; do
  echo "pulling $model..."
  ollama pull "$model"
done

echo
echo "ok: default model bundle pulled"
