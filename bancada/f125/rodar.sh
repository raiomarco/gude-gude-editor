#!/bin/bash
set -eu
uptime
awk '{exit ($1>60)}' /proc/loadavg
systemd-run --user --unit="gude-f125-$1-$$" --collect --wait --pipe --working-directory="$PWD" -p AllowedCPUs=20-25 -p CPUQuota=600% -p MemoryMax=4G bash "$PWD/carga.sh" "$@"
