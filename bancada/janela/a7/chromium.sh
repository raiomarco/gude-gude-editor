#!/usr/bin/bash
set -u
unidade="gude-a7-chromium-$$.scope"
systemd-run --user --scope --unit="$unidade" -p MemoryMax=4G --quiet taskset -c 12-13,16-19 \
  env DBUS_SESSION_BUS_ADDRESS=unix:path=/tmp/gude-chromium-sem-barramento /usr/bin/chromium "$@"
resultado=$?
if ((resultado)); then systemctl --user reset-failed "$unidade" 2>/dev/null || true; fi
exit "$resultado"
