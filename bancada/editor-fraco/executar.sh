#!/usr/bin/bash
set -eu
: "${F42_TEMP:?Informe o diretório temporário da medição}"
fila="$HOME/liderancas/carga.tsv"
chave="gude-f42-$$"
export F42_SCOPE="$chave-chromium"
(
  flock -x 9
  printf 'gude\t%s\t%s\tF42 Chromium 20–27 em software, Node 28, 4 GiB, PID %s\n' "$chave" "$(date -Is)" "$$" >> "$fila"
) 9>"$fila.lock"
limpar() {
  (
    flock -x 9
    awk -F '\t' -v chave="$chave" '$2 != chave' "$fila" > "$fila.$chave"
    mv "$fila.$chave" "$fila"
  ) 9>"$fila.lock"
}
trap limpar EXIT
export TMPDIR="$F42_TEMP"
if [[ $1 == prova ]]; then
  taskset -c 28 node "$(dirname "$0")/medir.mjs" "$@"
else
  taskset -c 28 xvfb-run -a -s '-screen 0 2800x1800x24 -nolisten tcp' node "$(dirname "$0")/medir.mjs" "$@"
fi
