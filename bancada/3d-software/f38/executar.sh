#!/usr/bin/bash
set -euo pipefail
: "${F34_TEMP:?Prepare o diretório temporário da F38}"
aqui=$(cd "$(dirname "$0")" && pwd)
fila=~/liderancas/carga.tsv
chave="gude-f38-$1-$$"
(
  flock -x 9
  printf 'gude\t%s\t%s\tF38 Chromium 4–11, Node 2, PID %s\n' "$chave" "$(date -Is)" "$$" >> "$fila"
) 9>"$fila.lock"
limpar() {
  (
    flock -x 9
    awk -F '\t' -v chave="$chave" '$2 != chave' "$fila" > "$fila.$chave"
    mv "$fila.$chave" "$fila"
  ) 9>"$fila.lock"
}
trap limpar EXIT

modo=$1
shift
case "$modo" in
  pixel) F38_ESCOPO=gude-f38 taskset -c 2 node "$aqui/../pixels.mjs" "$@" ;;
  janela) xvfb-run -a -s '-screen 0 2800x1800x24 -nolisten tcp' \
    taskset -c 2 node "$F34_TEMP/bancada/pc-fraco/rodar.mjs" "$@" ;;
  *) printf 'Modo desconhecido: %s\n' "$modo" >&2; exit 2 ;;
esac
