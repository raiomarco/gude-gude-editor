#!/usr/bin/bash
set -eu
exec systemd-run --user --scope --quiet --collect --unit="${F51_SCOPE:?}" -p MemoryMax=4G \
  taskset -c "${F34_CPUS:?}" env DBUS_SESSION_BUS_ADDRESS="unix:path=${F34_TEMP:?}/sem-barramento" "${F34_BIN:?}" "$@"
