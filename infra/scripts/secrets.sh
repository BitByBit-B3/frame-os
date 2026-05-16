#!/usr/bin/env bash
set -euo pipefail

: "${GEMINI_API_KEY:?GEMINI_API_KEY must be set in the shell env}"
: "${GROQ_API_KEY:=}"
: "${PEXELS_API_KEY:=}"

echo "refreshing 'api-keys' secret in namespace 'frameos'..."
kubectl -n frameos delete secret api-keys --ignore-not-found
kubectl -n frameos create secret generic api-keys \
  --from-literal=GEMINI_API_KEY="$GEMINI_API_KEY" \
  --from-literal=GROQ_API_KEY="$GROQ_API_KEY" \
  --from-literal=PEXELS_API_KEY="$PEXELS_API_KEY" \
  --from-literal=S3_ACCESS_KEY="frameos" \
  --from-literal=S3_SECRET_KEY="frameoslocalkey"

echo "ok: secrets loaded"
