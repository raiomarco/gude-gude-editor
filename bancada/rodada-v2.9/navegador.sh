#!/usr/bin/bash
set -euo pipefail
awk 'NR == 1 { exit ($1 > 60) }' /proc/loadavg
exec systemd-run --user --scope --quiet --collect --unit="$R5_SCOPE" -p MemoryMax=4G -- \
  taskset -c 4-11 env DBUS_SESSION_BUS_ADDRESS="unix:path=$R5_TMP/sem-barramento" "$R5_CHROMIUM" "$@"
