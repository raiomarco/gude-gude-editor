#!/usr/bin/bash
set -euo pipefail
exec systemd-run --user --scope --quiet --collect --unit="$F92_SCOPE" -p MemoryMax=4G -- \
  taskset -c "${F73_CPUS:-4-11}" /usr/bin/chromium "$@"
