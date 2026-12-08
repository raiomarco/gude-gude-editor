#!/usr/bin/bash
set -euo pipefail
modo=$1
shift
pasta=$(cd "$(dirname "$0")" && pwd)
export TMPDIR="$pasta"
fila="$HOME/liderancas/carga.tsv"
chave="gude-f78-$modo-$$"
registrar() {
  flock -x 9
  awk 'NR == 1 { exit ($1 > 60) }' /proc/loadavg || return 61
  while read -r pid; do
    if kill -0 "$pid" 2>/dev/null; then
      echo "Outra unidade GUDE está ativa ($pid)." >&2
      return 62
    fi
  done < <(awk -F '\t' '$1 == "gude" && $5 ~ /^[0-9]+$/ { print $5 }' "$fila")
  printf 'gude\t%s\t%s\tF78 %s\t%s\n' "$chave" "$(date -Is)" "$modo" "$$" >> "$fila"
}
limpar() {
  flock -x 9
  awk -F '\t' -v chave="$chave" '$2 != chave' "$fila" > "$fila.$chave"
  mv "$fila.$chave" "$fila"
}
until registrar 9>"$fila.lock"; do sleep 4; done
trap 'limpar 9>"$fila.lock"' EXIT
trap 'exit 143' TERM
trap 'exit 130' INT
if [[ $modo == fisica ]]; then
  for sufixo in '' -extra -estresse -queda -botao-e-porta; do
    taskset -c 18 node "$pasta/bancada/conferir.mjs" comparar "$1" "$pasta/bancada/referencia-a174470$sufixo.json"
  done
elif [[ $modo == cmd ]]; then
  export R5B_UNIDADE="$chave"
  "$@"
else
  echo "Use fisica ou cmd." >&2
  exit 2
fi
