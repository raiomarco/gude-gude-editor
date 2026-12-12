#!/usr/bin/bash
set -euo pipefail
raiz=$1
repo=$2
shift 2
cd "$repo"
R=bancada/r6b2/roteiros
E=bancada/r6b2/evidencias
ledger="$E/etapas.tsv"
if [[ ! -e $ledger ]]; then printf 'fim\tetapa\tsaida\n' > "$ledger"; fi
touch "$raiz/bloqueadas"
nomes=(leituras-rapier montagem-editor reuso-editor avisos-indice)

etapa() {
  local nome=$1 arq="$1.jsonl" status=0
  shift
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
selecionar() {
  local alvo ativas=()
  for alvo in "${nomes[@]}"; do
    if ! bloqueada "$alvo"; then ativas+=("$alvo"); fi
  done
  export R6B1_ALVOS
  R6B1_ALVOS=$(IFS=,; printf '%s' "${ativas[*]}")
}
provas_de_imagem() {
  local nome=$1
  shift
  selecionar
  if [[ -z $R6B1_ALVOS ]] || concluida "$nome"; then return; fi
  if ! etapa "$nome" bash "$R/navegador.sh" "$raiz" "$@"; then
    local novas
    novas=$(jq -r 'select(.tipo=="prova" and ((.rgba|length)>0 or (.estados|length)>0)) | .nome' "$raiz/$nome.jsonl" | sort -u)
    if [[ -n $novas ]]; then
      while read -r alvo; do bloquear "$alvo"; done <<< "$novas"
    fi
    if [[ -z $novas ]] || jq -se 'any(.[]; .tipo=="erro")' "$raiz/$nome.jsonl" >/dev/null; then
      printf '%s falha de infraestrutura em %s\n' "$(date -Is)" "$nome" >&2
      return 1
    fi
  fi
}
for grupo in "$@"; do
  case "$grupo" in
    dirigidas)
      selecionar
      if ! bloqueada reuso-editor && ! concluida codigo; then
        if ! etapa codigo taskset -c 18 node --no-warnings "$raiz/codigo-r6b2.mjs" "$raiz"; then
          if rg -q 'AssertionError' "$raiz/codigo.jsonl.err"; then bloquear reuso-editor; else exit 1; fi
        fi
      fi
      if ! bloqueada reuso-editor && ! concluida jogo; then
        if ! etapa jogo bash "$R/navegador.sh" "$raiz" jogo rtx 1; then
          if jq -se 'any(.[]; .tipo=="igualdade-jogo")' "$raiz/jogo.jsonl" >/dev/null; then bloquear reuso-editor; else exit 1; fi
        fi
      fi
      if ! bloqueada avisos-indice && ! concluida avisos; then
        if ! etapa avisos taskset -c 18 node --no-warnings "$raiz/f92/avisos.mjs" prova "$raiz"; then
          if rg -q 'AssertionError' "$raiz/avisos.jsonl.err"; then bloquear avisos-indice; else exit 1; fi
        fi
      fi
      ;;
    r5|seis-cortes)
      for perfil in software rtx; do
        for dpr in 1 2; do
          for custo in 2 9; do
            for worker in 0 1; do
              provas_de_imagem "$grupo-$perfil-dpr$dpr-${custo}ms-w$worker" "$grupo" "$perfil" "$dpr" "$custo" "$worker"
            done
          done
        done
      done
      ;;
    ganho)
      selecionar
      for perfil in rtx software; do
        if [[ -n $R6B1_ALVOS ]] && ! concluida "ganho-$perfil"; then
          etapa "ganho-$perfil" bash "$R/navegador.sh" "$raiz" tempo "$perfil" 1
        fi
      done
      if ! bloqueada avisos-indice && ! concluida ganho-avisos; then
        if ! etapa ganho-avisos bash "$R/navegador.sh" "$raiz" avisos rtx 1; then
          if rg -q 'AssertionError.*b canhoes-' "$raiz/ganho-avisos.jsonl.err"; then bloquear avisos-indice; else exit 1; fi
        fi
      fi
      ;;
    *) exit 2 ;;
  esac
done
