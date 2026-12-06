#!/usr/bin/bash
set -eu
exec systemd-run --user --scope --quiet --collect --unit="${F42_SCOPE:?}" -p MemoryMax=4G -- \
  taskset -c "${F55_CPUS:-4-11}" env DBUS_SESSION_BUS_ADDRESS="unix:path=${F42_TEMP:?}/sem-barramento" "${F42_CHROMIUM:?}" "$@"
