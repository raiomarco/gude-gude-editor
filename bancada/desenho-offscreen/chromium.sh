#!/usr/bin/bash
systemd-run --user --scope --quiet --collect --unit="$F57_ESCOPO" -p MemoryMax=4G -- \
  taskset -c "$F57_CPUS" env DBUS_SESSION_BUS_ADDRESS="unix:path=$TMPDIR/sem-barramento" "$F57_CHROMIUM" "$@"
resultado=$?
if ((resultado)); then systemctl --user reset-failed "$F57_ESCOPO.scope" 2>/dev/null || true; fi
exit "$resultado"
