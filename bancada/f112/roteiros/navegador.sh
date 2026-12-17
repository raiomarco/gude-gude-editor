#!/usr/bin/bash
set -euo pipefail
awk '{exit ($1>=10)}' /proc/loadavg
exec systemd-run --user --scope --quiet --collect --unit="$ESCOPO" -p MemoryMax=4G -- \
  taskset -c 8-15 env DBUS_SESSION_BUS_ADDRESS="unix:path=$TMPDIR/sem-barramento" \
  "$HOME/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome" "$@"
