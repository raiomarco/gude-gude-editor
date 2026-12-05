#!/usr/bin/bash
set -eu
: "${F34_TEMP:?Informe o diretório temporário preparado para a F34}"
fila="$HOME/liderancas/carga.tsv"
chave="gude-f34-$$"
(
  flock -x 9
  printf 'gude\t%s\t%s\tF34 Chromium janela 4 GiB, PID %s\n' "$chave" "$(date -Is)" "$$" >> "$fila"
) 9>"$fila.lock"
limpar() {
  (
    flock -x 9
    awk -F '\t' -v chave="$chave" '$2 != chave' "$fila" > "$fila.$chave"
    mv "$fila.$chave" "$fila"
  ) 9>"$fila.lock"
}
trap limpar EXIT
xvfb-run -a -s '-screen 0 2800x1800x24 -nolisten tcp' taskset -c 2 node "$(dirname "$0")/rodar.mjs" "$@"
