#!/usr/bin/bash
exec systemd-run --user --scope --quiet --collect --unit="${F92_SCOPE:-${GUDE_UNIDADE}-chromium}" -p MemoryMax=4G -- "$HOME/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome" "$@"
