#!/usr/bin/env bash
set -eu
cd "$(dirname "$0")/../.."
while awk '$1>60{exit 0}{exit 1}' /proc/loadavg; do sleep 10; done
mkdir -p .gude-a201 bancada/a201/dados
export TMPDIR="$PWD/.gude-a201"
export PLAYWRIGHT_CORE="${PLAYWRIGHT_CORE:-$HOME/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright-core/index.mjs}"
export CHROMIUM="${CHROMIUM:-$HOME/.cache/ms-playwright/chromium_headless_shell-1255/chrome-headless-shell-linux64/chrome-headless-shell}"
exec systemd-run --user --slice=app-carga.slice --scope -q nice -n 15 "$@"
