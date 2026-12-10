#!/usr/bin/bash
set -u
unidade="gude-f90-chromium-$$.scope"
systemd-run --user --scope --quiet --collect --unit="$unidade" -p MemoryMax=4G --   taskset -c 20-27 env DBUS_SESSION_BUS_ADDRESS="unix:path=$TMPDIR/sem-barramento"   "$F90_CHROMIUM" "$@"
resultado=$?
if ((resultado)); then systemctl --user reset-failed "$unidade" 2>/dev/null || true; fi
exit "$resultado"
