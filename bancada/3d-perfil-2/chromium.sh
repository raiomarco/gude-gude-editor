#!/usr/bin/bash
set -euo pipefail
exec systemd-run --user --scope --quiet --collect --unit="$F75_SCOPE" -p MemoryMax=4G -- \
  taskset -c "$F75_CPUS" env DBUS_SESSION_BUS_ADDRESS="unix:path=$TMPDIR/sem-barramento" "$F75_CHROMIUM" "$@"
