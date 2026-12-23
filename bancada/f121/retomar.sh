#!/usr/bin/bash
# Retoma apenas o raster cuja execução terminou. Cada ramo ocupa 8/32 CPUs.
set -euo pipefail
raster=$1
[[ $raster = software || $raster = rtx ]]
t=/tmp/gude-f121
a=$PWD/bancada/f121
while ! awk '{exit ($1>60)}' /proc/loadavg; do sleep 15; done
systemd-run --user --unit="gude-f121-$raster" --collect --working-directory="$t" -p StandardOutput="append:$t/$raster.log" -p StandardError=inherit /usr/bin/bash "$a/carga.sh" "$raster" bash "$a/raster.sh" "$t" "$a" "$raster"
