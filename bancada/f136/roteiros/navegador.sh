#!/usr/bin/bash
set -euo pipefail
awk 'NR == 1 { exit ($1 > 60) }' /proc/loadavg
exec systemd-run --user --scope --quiet --collect --unit="gude-f136-chr-$$-$RANDOM" -p MemoryMax=4G -- \
  env DBUS_SESSION_BUS_ADDRESS="unix:path=/tmp/gude-f136-sem-dbus" "${F136_BIN_CHROMIUM:-/usr/bin/chromium}" "$@"
