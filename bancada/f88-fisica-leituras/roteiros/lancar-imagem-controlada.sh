#!/usr/bin/bash
set -euo pipefail
p=${F88_TMP:?}
limite=$1
until ! systemctl --user is-active --quiet gude-f88-camera.service; do sleep 5; done
node "$p/roteiros/classificar-web.mjs"
for arq in fisica-v29-worker fisica-otimizada; do test "$(rg -c '^IGUAL' "$p/evidencias/$arq.log")" -eq 44; done
read -r v29 otimizada pagina < "$p/evidencias/revisoes.tsv"
cp "$p/evidencias/fisica-otimizada.log" "$p/prova/f81/evidencias/fisica.log"
restante=$((limite - $(date +%s)))
test "$restante" -gt 60
systemd-run --user --unit=gude-f88-imagem --collect -p "RuntimeMaxSec=$restante" -p TimeoutStopSec=15s \
  --setenv="F88_TMP=$p" --working-directory="$PWD" \
  bash "$p/roteiros/unidade.sh" imagem bash -c 'exec bash "$F88_TMP/roteiros/provas-imagem.sh" "$1" "$2" > "$F88_TMP/evidencias/etapas-imagem.log" 2>&1' f88 "$otimizada" "$pagina"
until ! systemctl --user is-active --quiet gude-f88-imagem.service; do sleep 5; done
cat "$p/evidencias/etapas-imagem.log"
