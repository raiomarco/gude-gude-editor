#!/usr/bin/bash
set -euo pipefail
exec systemd-run --user --scope --quiet --collect --unit="$F73_SCOPE" -p MemoryMax=4G -- \
  taskset -c "$F73_CPUS" env DBUS_SESSION_BUS_ADDRESS="unix:path=$TMPDIR/sem-barramento" "$F73_CHROMIUM" "$@"
