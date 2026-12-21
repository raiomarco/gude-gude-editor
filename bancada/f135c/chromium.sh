#!/bin/bash
exec systemd-run --user --scope --quiet --collect --unit=gude-f135c-chrome-$$ -p MemoryMax=4G /usr/bin/chromium "$@"
