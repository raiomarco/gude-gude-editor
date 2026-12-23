#!/usr/bin/bash
# Pode iniciar assim que as 24 séries da RTX terminarem, com a faixa 8–15 livre.
set -euo pipefail
t=/tmp/gude-f121
a=$PWD/bancada/f121
[[ $(find "$a/dados/imagem" -maxdepth 1 -name '*-rtx-*.jsonl.gz' | wc -l) == 24 ]]
if systemctl --user is-active --quiet gude-f121-rtx; then exit 1; fi
while ! awk '{exit ($1>60)}' /proc/loadavg; do sleep 15; done
systemd-run --user --unit=gude-f121-controles-rtx --collect --working-directory="$t" -p StandardOutput="append:$t/controles-rtx.log" -p StandardError=inherit /usr/bin/bash "$a/carga.sh" rtx node "$a/repinturas.mjs" "$t" "$a" rtx
