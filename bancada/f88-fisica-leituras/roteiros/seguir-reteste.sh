#!/usr/bin/bash
set -euo pipefail
p=${F88_TMP:?}
limite=$1
until ! systemctl --user is-active --quiet gude-f88-camera.service; do sleep 5; done
codigo=0
node "$p/roteiros/classificar-web.mjs" || codigo=$?
if [[ $codigo == 0 ]]; then exit 0; fi
if [[ $codigo != 2 ]]; then exit "$codigo"; fi
systemd-run --user --unit=gude-f88-reteste --collect -p RuntimeMaxSec=1100 -p TimeoutStopSec=15s \
  --setenv="F88_TMP=$p" --working-directory="$PWD" \
  bash "$p/roteiros/unidade.sh" reteste bash -c 'exec bash "$F88_TMP/roteiros/reteste-controlado.sh" > "$F88_TMP/evidencias/etapas-reteste.log" 2>&1'
until ! systemctl --user is-active --quiet gude-f88-reteste.service; do sleep 5; done
cat "$p/evidencias/etapas-reteste.log"
bash "$p/roteiros/lancar-imagem-controlada.sh" "$limite"
