#!/usr/bin/bash
set -euo pipefail
exec systemd-run --user --scope --quiet --collect --unit="$GUDE_UNIDADE-chromium-$$" -p MemoryMax=4G -- \
  taskset -c 4-11 env DBUS_SESSION_BUS_ADDRESS="unix:path=$TMPDIR/sem-barramento" "$F90_CHROMIUM" "$@"
