#!/usr/bin/bash
set -euo pipefail
t=$1
b="$t/bancada295/bancada"
# Um só serviço, até seis processos da bancada, um por referência.
for alvo in hover lados codificar; do
  jobs=()
  arquivos=()
  i=0
  for sufixo in '' -extra -estresse -queda -botao-e-porta -v295; do
    origem="$b/referencia-b340a53$sufixo.json"
    log="$t/tmp/$alvo$sufixo.log"
    arquivos+=("$log")
    ( printf '%s %s %s\n' "$(date -Is)" "$alvo" "${origem##*/}"
      exec taskset -c "$((4+2*i))" node --no-warnings "$b/conferir.mjs" comparar "$t/$alvo" "$origem"
    ) > "$log" &
    jobs+=("$!")
    i=$((i+1))
  done
  rc=0
  for pid in "${jobs[@]}"; do wait "$pid" || rc=$?; done
  cat "${arquivos[@]}" > "$t/evidencias/fisica-$alvo.log"
  printf '%s\t%s\t%s\n' "$(date -Is)" "fisica-$alvo" "$rc" >> "$t/evidencias/etapas.tsv"
  if ((rc)); then exit "$rc"; fi
  echo "$alvo $(date -Is)"
done
