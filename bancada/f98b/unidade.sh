#!/bin/bash
set -euo pipefail
etapa=$1
shift
until awk 'NR==1 {exit ($1>60)}' /proc/loadavg; do sleep 10; done
systemd-run --user --unit="gude-f98b-$etapa" --collect --working-directory="$PWD" --wait --pipe bash "$PWD/carga.sh" "$etapa" "$@"
