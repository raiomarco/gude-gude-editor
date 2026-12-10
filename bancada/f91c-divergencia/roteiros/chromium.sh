#!/usr/bin/bash
set -euo pipefail
exec systemd-run --user --scope --quiet --collect --unit="gude-f91c-chromium-$$" -p MemoryMax=4G -- /usr/bin/chromium "$@"
