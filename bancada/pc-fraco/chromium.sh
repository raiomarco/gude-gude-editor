#!/usr/bin/bash
exec systemd-run --user --scope --quiet --unit="gude-f34-${F34_PERFIL}" -p MemoryMax=4G -- \
  taskset -c "$F34_CPUS" env DBUS_SESSION_BUS_ADDRESS="unix:path=$F34_TEMP/sem-barramento" "$F34_BIN" "$@"
