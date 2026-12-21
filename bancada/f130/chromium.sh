#!/usr/bin/bash
exec systemd-run --user --scope --quiet --collect --unit=gude-f130-chrome-$$ -p MemoryMax=4G -p AllowedCPUs=8-15 /tmp/gude-f130/chrome-linux64/chrome "$@"
