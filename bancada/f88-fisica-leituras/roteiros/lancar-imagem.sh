#!/usr/bin/bash
set -euo pipefail
p=${F88_TMP:?}
limite=$1
until ! systemctl --user is-active --quiet gude-f88-qualificar.service; do sleep 5; done
bash "$p/roteiros/resumir-web.sh"
for fase in otimizada-a otimizada-b v29-a v29-b; do
  metricas=4
  if [[ $fase == otimizada-* ]]; then metricas=8; fi
  arquivo="$p/evidencias/resumo-$fase.jsonl"
  if ! jq -es --argjson n "$metricas" 'length==$n and all(.[]; .pares==3 and .estado!="piora")' "$arquivo" > /dev/null; then
    printf 'Aguardando conferência de %s\n' "$fase"
    exit 2
  fi
done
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
