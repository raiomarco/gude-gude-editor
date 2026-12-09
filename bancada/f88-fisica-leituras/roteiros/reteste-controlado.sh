#!/usr/bin/bash
set -euo pipefail
p=${F88_TMP:?}
read -r v29 otimizada pagina < "$p/evidencias/revisoes.tsv"
arquivo="$p/evidencias/classificacao-web.jsonl"
mapfile -t perdas < <(jq -sr '[.[]|select(.estado=="piora")|[.fase,(.caso|split(":")[1])]]|unique[]|@tsv' "$arquivo")
for perda in "${perdas[@]}"; do
  IFS=$'\t' read -r fase caso <<< "$perda"
  perfil=${fase##*-}
  base=fbe8957
  candidata=$otimizada
  if [[ $fase == v29-* ]]; then base=a174470; candidata=$v29; fi
  anterior="$p/evidencias/$fase.jsonl"
  if [[ $perfil == a ]]; then anterior="$p/evidencias/camera-$fase-$caso.jsonl"; fi
  test -s "$anterior"
  awk 'NR == 1 {exit ($1 > 60)}' /proc/loadavg
  nome="camera-reteste-$fase-$caso"
  printf 'início %s %s\n' "$nome" "$(date -Is)"
  F88_MODULOS=f79-camera F79_PARES=3 F79_MS=4500 F79_WORKERS=${caso##*w} F79_BASE="$base" \
    bash "$p/roteiros/navegador.sh" "$nome" "$perfil" "$candidata" "^$caso$"
  artefato="$p/evidencias/camera-agregado-$fase-$caso.jsonl"
  jq -c --arg caso "$caso" 'select(.tipo=="tomada" and .caso.nome==$caso)' "$anterior" > "$artefato"
  jq -c 'select(.tipo=="tomada") | .par+=3' "$p/evidencias/$nome.jsonl" >> "$artefato"
  node "$p/roteiros/resumir-ganho.mjs" "$artefato" > "$p/evidencias/resumo-camera-agregado-$fase-$caso.jsonl"
  node "$p/roteiros/conferir-camera-web.mjs" "$artefato" >> "$p/evidencias/conferencia-camera-reteste.jsonl"
  printf 'fim %s %s\n' "$nome" "$(date -Is)"
done
