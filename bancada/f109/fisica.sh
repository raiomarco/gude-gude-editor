#!/usr/bin/bash
set -euo pipefail
t=$1
b="$t/ref/bancada"
# Um só serviço, até seis processos da bancada, um por referência.
for alvo in "${@:2}"; do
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
  cat "${arquivos[@]}" > "$t/aud/bancada/f109/dados/fisica-$alvo.log"
  printf '%s\t%s\t%s\n' "$(date -Is)" "fisica-$alvo" "$rc" >> "$t/aud/bancada/f109/dados/etapas.tsv"
  if ((rc)); then exit "$rc"; fi
  echo "$alvo $(date -Is)"
done
