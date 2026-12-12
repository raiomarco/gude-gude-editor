#!/usr/bin/bash
set -euo pipefail
raiz=$1
repo=$2
shift 2
cd "$repo"
R=bancada/r6b2/roteiros
Anterior=bancada/r6b1/roteiros
E=bancada/r6b2/evidencias
ledger="$E/etapas.tsv"
if [[ ! -e $ledger ]]; then printf 'fim\tetapa\tsaida\n' > "$ledger"; fi
touch "$raiz/bloqueadas"
nomes=(leituras-rapier montagem-editor reuso-editor avisos-indice)
etapa() {
  local nome=$1 arq=$2 status=0
  shift 2
  printf '%s início %s\n' "$(date -Is)" "$nome"
  bash "$R/carga.sh" "$nome" "$@" > "$raiz/$arq" 2> "$raiz/$arq.err" || status=$?
  printf '%s\t%s\t%s\n' "$(date -Is)" "$nome" "$status" >> "$ledger"
  cp "$raiz/$arq" "$raiz/$arq.err" "$E/"
  bash "$R/publicar.sh" "$repo" "Registra a prova R6b-2 $nome" "$ledger" "$E/$arq" "$E/$arq.err" || exit 1
  printf '%s fim %s saída=%s\n' "$(date -Is)" "$nome" "$status"
  return "$status"
}
concluida() {
  awk -F '\t' -v nome="$1" '$2==nome && $3==0 { passou=1 } END { exit !passou }' "$ledger"
}
bloqueada() { rg -Fxq "$1" "$raiz/bloqueadas"; }
bloquear() { printf '%s\n' "$1" >> "$raiz/bloqueadas"; }
for grupo in "$@"; do
  case "$grupo" in
    fisica)
      for alvo in "${nomes[@]}"; do
        if bloqueada "$alvo" || concluida "fisica-$alvo"; then continue; fi
        if ! etapa "fisica-$alvo" "fisica-$alvo.log" bash "$Anterior/fisica.sh" "$raiz" "$alvo"; then
          if rg -q 'DIFERENTE' "$raiz/fisica-$alvo.log"; then bloquear "$alvo"; else exit 1; fi
        fi
      done
      ;;
    checkpoint)
      for alvo in "${nomes[@]}"; do
        if bloqueada "$alvo" || concluida "checkpoint-$alvo"; then continue; fi
        if ! etapa "checkpoint-$alvo" "checkpoint-$alvo.jsonl" taskset -c 18 node --no-warnings "$R/checkpoint.mjs" "$raiz" "$alvo"; then
          if rg -q 'AssertionError' "$raiz/checkpoint-$alvo.jsonl.err"; then bloquear "$alvo"; else exit 1; fi
        fi
      done
      ;;
    *) exit 2 ;;
  esac
done
