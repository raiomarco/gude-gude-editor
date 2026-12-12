#!/usr/bin/bash
set -euo pipefail
t=$1
a=$2
shift 2
R="$a/bancada/r6b3/roteiros"
E="$a/bancada/r6b3/evidencias"
touch "$t/bloqueadas"
for grupo in "$@"; do
  for perfil in software rtx; do
    for dpr in 1 2; do
      for custo in 2 9; do
        for worker in 0 1; do
          nome="$grupo-$perfil-dpr$dpr-${custo}ms-w$worker"
          if [[ -e $E/etapas.tsv ]] && awk -F '\t' -v n="$nome" '$2==n && $3==0 { passou=1 } END { exit !passou }' "$E/etapas.tsv"; then
            if [[ $grupo != r5 ]] || jq -se --arg perfil "$perfil" 'any(.[]; .tipo=="perfil" and .coresDaFita and
                ($perfil != "rtx" or .intervaloRTX == 200))' "$E/$nome.log" >/dev/null; then continue; fi
          fi
          alvos=()
          for alvo in desenho-cache diagnostico-testar worker-testar-a4; do
            if ! rg -Fxq "$alvo" "$t/bloqueadas"; then alvos+=("$alvo"); fi
          done
          if [[ ${#alvos[@]} = 0 ]]; then exit 0; fi
          R6B1_ALVOS=$(IFS=,; printf '%s' "${alvos[*]}")
          export R6B1_ALVOS
          unset R6B3_CONTINUAR
          if [[ $grupo = r5 && -s "$E/$nome.log" ]]; then export R6B3_CONTINUAR="$E/$nome.log"; fi
          if ! bash "$R/etapa.sh" "$t" "$a" "$nome" bash "$R/navegador.sh" "$t" "$grupo" "$perfil" "$dpr" "$custo" "$worker"; then
            novas=$(jq -r 'select(.tipo=="prova" and ((.rgba|length)>0 or (.estados|length)>0)) | .nome' "$E/$nome.log" | sort -u)
            if [[ -n $novas ]]; then
              printf '%s\n' "$novas" >> "$t/bloqueadas"
            fi
            if [[ -z $novas ]] || jq -se 'any(.[]; .tipo=="erro")' "$E/$nome.log" >/dev/null; then
              echo "Falha de execução da fita $nome" >&2
              exit 1
            fi
          fi
        done
      done
    done
  done
done
