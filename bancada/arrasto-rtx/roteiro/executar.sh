#!/usr/bin/bash
set -eu
: "${F42_TEMP:?Informe o diretório temporário da medição}"
fila="$HOME/liderancas/carga.tsv"
chave="gude-f50-$$"
export F42_SCOPE="$chave-chromium"
(
  flock -x 9
  printf 'gude\t%s\t%s\tF50 prova de pixels Chromium 4–11, Node 2, 4 GiB, PID %s\n' "$chave" "$(date -Is)" "$$" >> "$fila"
) 9>"$fila.lock"
limpar() {
  (
    flock -x 9
    awk -F '\t' -v chave="$chave" '$2 != chave' "$fila" > "$fila.$chave"
    mv "$fila.$chave" "$fila"
  ) 9>"$fila.lock"
}
trap limpar EXIT
trap 'exit 130' INT
trap 'exit 143' TERM
export TMPDIR="$F42_TEMP"
taskset -c 2 xvfb-run -a -s '-screen 0 2800x1800x24 -nolisten tcp' node "$(dirname "$0")/medir.mjs" "$@"
