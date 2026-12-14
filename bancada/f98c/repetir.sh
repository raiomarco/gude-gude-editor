#!/usr/bin/bash
set -euo pipefail
t=$1
shift
for serie in "$@"; do
  [[ $serie =~ ^f73-([ab])-w([01])-([29])$ ]]
  comando=(bash "$t/navegador.sh" "$t" f73 "${BASH_REMATCH[1]}" "${BASH_REMATCH[2]}" "${BASH_REMATCH[3]}")
  git cat-file -e "HEAD:bancada/f98c/dados/$serie.jsonl.gz"
  for modo in limpa tempo; do
    etapa="$modo-$serie"
    if grep -qs 'Finished with result: success' "dados/$etapa.err"; then continue; fi
    extra=()
    if [[ $modo == tempo ]]; then extra=(bash perturbar.sh); fi
    bash unidade.sh "$etapa" env F98C_REPETIR="$serie" "${extra[@]}" "${comando[@]}"
  done
done
