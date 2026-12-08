#!/usr/bin/bash
set -euo pipefail
exec systemd-run --user --scope --quiet --collect --unit="$F79_SCOPE" -p MemoryMax=4G -- \
  taskset -c "$F79_CPUS" env DBUS_SESSION_BUS_ADDRESS="unix:path=$TMPDIR/sem-barramento" "$F79_CHROMIUM" "$@"
