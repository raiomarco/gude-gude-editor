#!/usr/bin/bash
set -euo pipefail
p=${F88_TMP:?}
read -r v29 otimizada pagina < "$p/evidencias/revisoes.tsv"
read -r -a fases <<< "${F88_FASES:-otimizada-a otimizada-b v29-a v29-b}"
for fase in "${fases[@]}"; do
  perfil=${fase##*-}
  base=fbe8957
  candidata=$otimizada
  if [[ $fase == v29-* ]]; then base=a174470; candidata=$v29; fi
  arquivo="$p/evidencias/resumo-$fase.jsonl"
  mapfile -t casos < <(jq -sr '[.[] | select(.estado=="piora") | .caso | split(":")[1]] | unique[]' "$arquivo")
  for caso in "${casos[@]}"; do
    awk 'NR == 1 {exit ($1 > 60)}' /proc/loadavg
    nome="camera-$fase-$caso"
    printf 'início %s %s\n' "$nome" "$(date -Is)"
    F88_MODULOS=f79-camera F79_PARES=3 F79_MS=4500 F79_WORKERS=${caso##*w} F79_BASE="$base" \
      bash "$p/roteiros/navegador.sh" "$nome" "$perfil" "$candidata" "^$caso$"
    node "$p/roteiros/resumir-ganho.mjs" "$p/evidencias/$nome.jsonl" > "$p/evidencias/resumo-$nome.jsonl"
    printf 'fim %s %s\n' "$nome" "$(date -Is)"
  done
done
