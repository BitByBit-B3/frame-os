#!/usr/bin/env bash
set -euo pipefail

if kind get clusters | grep -qx "frameos"; then
  echo "deleting kind cluster 'frameos'..."
  kind delete cluster --name frameos
  echo "ok: cluster deleted"
else
  echo "ok: no kind cluster 'frameos' to delete"
fi
