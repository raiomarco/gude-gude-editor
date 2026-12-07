#!/usr/bin/bash
set -euo pipefail
exec systemd-run --user --scope --quiet --collect --unit="$F71_SCOPE" -p MemoryMax=4G -- \
  taskset -c "$F71_CPUS" env DBUS_SESSION_BUS_ADDRESS="unix:path=$TMPDIR/sem-barramento" "$F71_CHROMIUM" "$@"
