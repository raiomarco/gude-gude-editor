#!/usr/bin/bash
set -eu
exec systemd-run --user --scope --quiet --unit="${F42_SCOPE:?}" -p MemoryMax=4G -- \
  taskset -c 20-27 env DBUS_SESSION_BUS_ADDRESS="unix:path=${F42_TEMP:?}/sem-barramento" "${F42_CHROMIUM:?}" "$@"
