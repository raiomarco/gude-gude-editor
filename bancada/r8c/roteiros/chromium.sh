#!/usr/bin/bash
set -eu
while ! awk '{exit ($1>60)}' /proc/loadavg; do timeout 30 sleep 30 || true; done
exec systemd-run --user --scope --quiet --collect --unit="$GUDE_UNIDADE" -p MemoryMax=4G -- taskset -c 8-15 env DBUS_SESSION_BUS_ADDRESS="unix:path=$TMPDIR/sem-barramento" "$HOME/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome" "$@"
