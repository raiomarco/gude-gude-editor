#!/usr/bin/bash
set -euo pipefail
exec systemd-run --user --scope --quiet --collect --unit="gude-rtx2-chromium-$$" -p MemoryMax=4G -- /usr/bin/chromium "$@"
