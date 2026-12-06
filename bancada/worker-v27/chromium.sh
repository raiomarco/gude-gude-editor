#!/usr/bin/bash
exec systemd-run --user --scope --quiet --collect --unit="$F46_ESCOPO" -p MemoryMax=4G -- \
  taskset -c "$F52_BROWSER_CPUS" env DBUS_SESSION_BUS_ADDRESS="unix:path=$F46_TEMP/sem-barramento" "$F46_CHROMIUM" "$@"
