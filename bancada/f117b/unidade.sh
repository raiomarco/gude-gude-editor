#!/usr/bin/bash
set -euo pipefail
t=/tmp/gude-f117b-run
a=$PWD/bancada/f117b
while ! awk '{exit ($1>60)}' /proc/loadavg; do sleep 20; done
mkdir -p "$t"
systemd-run --user --unit=gude-f117b-imagem --collect --working-directory="$PWD" -p RuntimeMaxSec=8h -p StandardOutput="append:$t/unidade.log" -p StandardError=inherit /usr/bin/bash "$a/carga.sh" imagem bash "$a/$1.sh" "$t" "$a"
