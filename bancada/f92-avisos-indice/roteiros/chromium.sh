#!/usr/bin/bash
set -euo pipefail
[[ ${F92_CHROMIUM##*/} == chrome-headless-shell ]]
exec systemd-run --user --scope --quiet --collect --unit="$F92_SCOPE" -p MemoryMax=4G -- \
  taskset -c "${F92_CPUS:-20-27}" env DBUS_SESSION_BUS_ADDRESS="unix:path=$TMPDIR/sem-barramento" "$F92_CHROMIUM" "$@"
