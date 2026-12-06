#!/usr/bin/bash
set -euo pipefail
exec systemd-run --user --scope --quiet --collect --unit="gude-f67-chromium-$$" -p MemoryMax=4G \
  taskset -c "${F67_CPUS:?}" env DBUS_SESSION_BUS_ADDRESS="unix:path=${TMPDIR:?}/sem-barramento" "${F67_CHROMIUM:?}" "$@"
