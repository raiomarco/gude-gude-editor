#!/usr/bin/bash
exec systemd-run --user --scope --quiet --collect --unit="$F42_SCOPE" -p MemoryMax=4G -- \
  taskset -c "$F34_CPUS" env DBUS_SESSION_BUS_ADDRESS="unix:path=$F42_TEMP/sem-barramento" "$F42_CHROMIUM" "$@"
