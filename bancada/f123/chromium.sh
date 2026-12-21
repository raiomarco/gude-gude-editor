#!/usr/bin/bash
exec systemd-run --user --scope --quiet --unit=gude-f123-chrome-$$ -p MemoryMax=4G -p AllowedCPUs=8-15 /tmp/gude-f123/chrome-linux64/chrome "$@"
