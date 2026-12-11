#!/usr/bin/bash
set -euo pipefail
raiz=$1
repo=$2
shift 2
pasta="$repo/bancada/r6b1"
R="$pasta/roteiros"
E="$pasta/evidencias"
cd "$repo"
ledger="$E/etapas.tsv"
if [[ ! -e $ledger ]]; then
  printf 'fim\tetapa\tsaida\n' > "$ledger"
fi
etapa() {
  local nome=$1 arq=$2 status=0
  shift 2
  printf '%s início %s\n' "$(date -Is)" "$nome"
  bash "$R/carga.sh" "$nome" "$@" > "$raiz/$arq" 2> "$raiz/$arq.err" || status=$?
  printf '%s\t%s\t%s\n' "$(date -Is)" "$nome" "$status" >> "$ledger"
  cp "$raiz/$arq" "$E/"
  cp "$raiz/$arq.err" "$E/"
  bash "$R/publicar.sh" "$repo" "Registra a prova R6b-1 $nome" "bancada/r6b1" || exit 1
  printf '%s fim %s saída=%s\n' "$(date -Is)" "$nome" "$status"
  return "$status"
}
concluidas() {
  local nome=$1
  awk -F '\t' -v nome="$nome" '$2==nome && $3==0 { passou=1 } END { exit !passou }' "$ledger"
}
selecionar() {
  local alvo
  local nomes=(grade-fina preparar-pista codificar ima-editor combinada)
  local ativas=()
  for alvo in "${nomes[@]}"; do
    if ! rg -Fxq "$alvo" "$raiz/bloqueadas" &&
       { [[ $alvo != combinada ]] || ! rg -xq 'grade-fina|preparar-pista' "$raiz/bloqueadas"; }; then
      ativas+=("$alvo")
    fi
  done
  export R6B1_ALVOS
  R6B1_ALVOS=$(IFS=,; printf '%s' "${ativas[*]}")
}
bloquear() {
  printf '%s\n' "$1" >> "$raiz/bloqueadas"
  if [[ $1 == combinada ]]; then printf '%s\n' preparar-pista >> "$raiz/bloqueadas"; fi
}
provas_de_imagem() {
  local nome=$1
  shift
  selecionar
  if [[ -z $R6B1_ALVOS ]] || concluidas "$nome"; then return; fi
  local novas
  if ! etapa "$nome" "$nome.jsonl" /usr/bin/bash "$R/navegador.sh" "$raiz" "$@"; then
    novas=$(jq -r 'select(.tipo=="prova" and ((.rgba|length)>0 or (.estados|length)>0)) | .nome'       "$raiz/$nome.jsonl" | sort -u)
    if [[ -z $novas ]] || jq -e 'select(.tipo=="erro")' "$raiz/$nome.jsonl" >/dev/null; then
      printf '%s falha de infraestrutura em %s\n' "$(date -Is)" "$nome" >&2
      return 1
    fi
    while read -r alvo; do bloquear "$alvo"; done <<< "$novas"
  fi
}
touch "$raiz/bloqueadas"
for grupo in "$@"; do
  case "$grupo" in
    fisica)
      for alvo in grade-fina preparar-pista combinada codificar ima-editor; do
        if concluidas "fisica-$alvo" || rg -Fxq "$alvo" "$raiz/bloqueadas"; then continue; fi
        if ! etapa "fisica-$alvo" "fisica-$alvo.log" /usr/bin/bash "$R/fisica.sh" "$raiz" "$alvo"; then
          if rg -q 'DIFERENTE' "$raiz/fisica-$alvo.log"; then bloquear "$alvo"; else exit 1; fi
        fi
      done
      ;;
    checkpoint)
      for alvo in grade-fina preparar-pista combinada codificar ima-editor; do
        if concluidas "checkpoint-$alvo" || rg -Fxq "$alvo" "$raiz/bloqueadas"; then continue; fi
        if ! etapa "checkpoint-$alvo" "checkpoint-$alvo.jsonl" taskset -c 18 node --no-warnings "$R/checkpoint.mjs" "$raiz" "$alvo"; then
          if rg -q 'AssertionError' "$raiz/checkpoint-$alvo.jsonl.err"; then bloquear "$alvo"; else exit 1; fi
        fi
      done
      ;;
    codigo)
      if ! concluidas codigo && ! rg -Fxq codificar "$raiz/bloqueadas"; then
        if ! etapa codigo codigo.jsonl taskset -c 18 node --no-warnings "$R/codigo.mjs" "$raiz"; then
          if rg -q 'AssertionError' "$raiz/codigo.jsonl.err"; then bloquear codificar; else exit 1; fi
        fi
      fi
      ;;
    r5)
      for perfil in software rtx; do
        for dpr in 1 2; do provas_de_imagem "r5-$perfil-dpr$dpr" r5 "$perfil" "$dpr"; done
      done
      ;;
    seis-cortes)
      for perfil in software rtx; do
        for dpr in 1 2; do
          for custo in 2 9; do
            for worker in 0 1; do
              provas_de_imagem "seis-cortes-$perfil-dpr$dpr-${custo}ms-w$worker" seis-cortes "$perfil" "$dpr" "$custo" "$worker"
            done
          done
        done
      done
      ;;
    ganho)
      selecionar
      if [[ -n $R6B1_ALVOS ]] && ! concluidas ganho; then
        etapa ganho ganho.jsonl /usr/bin/bash "$R/navegador.sh" "$raiz" tempo rtx 1
      fi
      ;;
    *) exit 2 ;;
  esac
done
