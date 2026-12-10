#!/usr/bin/bash
set -euo pipefail
exec systemd-run --user --scope --quiet --collect --unit="gude-f91-chromium-$$" -p MemoryMax=4G -- \
  taskset -c 20-27 env DBUS_SESSION_BUS_ADDRESS="unix:path=/tmp/gude-f91-provas/sem-barramento" "$F91_CHROMIUM" "$@"
