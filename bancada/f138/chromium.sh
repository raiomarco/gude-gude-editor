#!/bin/bash
exec systemd-run --user --scope --quiet --collect --unit="gude-f138-chrome-$$" -p MemoryMax=4G /usr/bin/chromium "$@"
