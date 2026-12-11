#!/bin/bash
set -euo pipefail
exec systemd-run --user --scope --quiet --collect --unit="gude-f95-chromium-$$" -p MemoryMax=4G -- taskset -c 4-11 /usr/bin/chromium "$@"
