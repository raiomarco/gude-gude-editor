#!/usr/bin/env bash
set -euo pipefail
REPO="$(cd "$(dirname "$0")/../.." && pwd)"
GIT_COMMON="$(cd "$REPO" && git rev-parse --git-common-dir)"
PW_DIR="${PW_DIR:-/home/raiomarco/.npm/_npx/d6c95a2c1e52845a/node_modules/playwright-core}"
IMAGE="${PW_IMAGE:-mcr.microsoft.com/playwright:v1.65.1-noble}"
NOME="gude-z206-$$"

exec systemd-run --user --slice=app-carga.slice --scope -q nice -n 15 \
  docker run --rm --init --ipc=host --network none \
  --name "$NOME" \
  --cpus 4 --memory 4g \
  --user "$(id -u):$(id -g)" \
  -e HOME=/tmp \
  -e PLAYWRIGHT_CORE=/pw/index.mjs \
  -v "$REPO:$REPO" \
  -v "$GIT_COMMON:$GIT_COMMON:ro" \
  -v "$PW_DIR:/pw:ro" \
  -v "/tmp:/tmp" \
  -w "$REPO" \
  "$IMAGE" \
  node "$@"
