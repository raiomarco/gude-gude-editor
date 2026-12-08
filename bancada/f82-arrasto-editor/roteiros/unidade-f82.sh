#!/usr/bin/bash
set -euo pipefail
etapa=${1:?Informe o nome curto da etapa}
modo=${2:?Informe fisica ou cmd}
shift 2
pasta=$(cd "$(dirname "$0")" && pwd)
export TMPDIR="$pasta"
fila="$HOME/liderancas/carga.tsv"
chave="gude-f82-$etapa-$$"

registrar() {
  flock -x 9
  awk 'NR == 1 { exit ($1 > 60) }' /proc/loadavg || return 61
  while read -r pid; do
    if kill -0 "$pid" 2>/dev/null; then
      echo "Outra unidade GUDE viva ($pid)." >&2
      return 62
    fi
  done < <(awk -F '\t' '$1 == "gude" && $5 ~ /^[0-9]+$/ { print $5 }' "$fila")
  printf 'gude\t%s\t%s\tF82 %s\t%s\n' "$chave" "$(date -Is)" "$etapa" "$$" >> "$fila"
}

limpar() {
  flock -x 9
  local restante="$pasta/carga-sem-$chave.tsv"
  awk -F '\t' -v chave="$chave" '$2 != chave' "$fila" > "$restante"
  cat "$restante" > "$fila"
}

until registrar 9>"$fila.lock"; do sleep 4; done
trap 'limpar 9>"$fila.lock"' EXIT
trap 'exit 143' TERM
trap 'exit 130' INT

if [[ $modo == fisica ]]; then
  ref=${1:?Informe o SHA ou ref}
  arvore="$pasta/arvore-fisica-$etapa"
  mkdir -p "$arvore"
  git archive "$ref" | tar -x -C "$arvore"
  for sufixo in '' -extra -estresse -queda -botao-e-porta; do
    taskset -c 18 node "$pasta/bancada/conferir.mjs" comparar "$arvore" "$pasta/bancada/referencia-a174470$sufixo.json"
  done
elif [[ $modo == cmd ]]; then
  export R5B_UNIDADE="$chave"
  "$@"
else
  echo "Modo desconhecido: $modo" >&2
  exit 2
fi
