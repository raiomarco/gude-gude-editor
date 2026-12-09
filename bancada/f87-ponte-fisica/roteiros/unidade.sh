#!/usr/bin/bash
set -euo pipefail
modo=$1
shift
fila="$HOME/liderancas/carga.tsv"
chave="gude-f87-$modo-$$"
export TMPDIR=${F87_TMP:?Defina a pasta temporária da F87}/tmp
mkdir -p "$TMPDIR"
registrar() {
  flock -x 9
  awk 'NR == 1 { exit ($1 > 60) }' /proc/loadavg || { echo 'Load1 acima de 60.'; return 61; }
  while read -r pid; do
    if kill -0 "$pid" 2>/dev/null; then echo "Outra unidade GUDE está ativa ($pid)."; return 62; fi
  done < <(awk -F '\t' '$1 == "gude" && $5 ~ /^[0-9]+$/ { print $5 }' "$fila")
  printf 'gude\t%s\t%s\tF87 %s\t%s\n' "$chave" "$(date -Is)" "$modo" "$$" >> "$fila"
}
limpar() {
  flock -x 9
  awk -F '\t' -v chave="$chave" '$2 != chave' "$fila" > "$TMPDIR/$chave.tsv"
  cat "$TMPDIR/$chave.tsv" > "$fila"
}
registrar 9>"$fila.lock"
trap 'limpar 9>"$fila.lock"' EXIT
trap 'exit 130' INT
trap 'exit 143' TERM
"$@"
