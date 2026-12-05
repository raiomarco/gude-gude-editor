#!/usr/bin/bash
set -eu
: "${F34_TEMP:?Informe o diretório temporário da F35}"
fila="$HOME/liderancas/carga.tsv"
chave="gude-f35-$$"
(
  flock -x 9
  printf 'gude\t%s\t%s\tF35 Chromium 4 GiB, PID %s\n' "$chave" "$(date -Is)" "$$" >> "$fila"
) 9>"$fila.lock"
limpar() {
  (
    flock -x 9
    awk -F '\t' -v chave="$chave" '$2 != chave' "$fila" > "$fila.$chave"
    mv "$fila.$chave" "$fila"
  ) 9>"$fila.lock"
}
trap limpar EXIT
if [[ $1 == pixel ]]; then
  shift
  taskset -c 2 node "$@"
else
  shift
  xvfb-run -a -s '-screen 0 2800x1800x24 -nolisten tcp' taskset -c 2 node "$@"
fi
