#!/usr/bin/bash
set -euo pipefail
aqui=$(cd "$(dirname "$0")" && pwd)
export F57_PERFIL=${1:?Informe software ou rtx}
etapa=${2:?Informe a etapa}
export TMPDIR=${3:?Informe um diretório de temporários exclusivo}
shift 3
export F57_CHROMIUM=${F57_CHROMIUM:-"$HOME/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome"}
case "$F57_PERFIL" in
  software) export F57_CPUS=20-27 ;;
  rtx) export F57_CPUS=4-11 ;;
  *) exit 2 ;;
esac
mkdir -p "$TMPDIR"
fila="$HOME/liderancas/carga.tsv"
frente=${GUDE_FRENTE:-57}
unidade="gude-f$frente-$F57_PERFIL-$etapa-$$"
export F57_ESCOPO="$unidade-chromium"

registrar() {
  flock -x 9
  if ! awk 'NR == 1 { exit !($1 <= 60) }' /proc/loadavg; then
    echo 'Load1 acima de 60.' >&2
    return 1
  fi
  if awk -F '\t' '$1 == "gude" { ocupado = 1 } END { exit !ocupado }' "$fila"; then
    echo 'Já existe uma unidade do GUDE na fila.' >&2
    return 1
  fi
  printf 'gude\t%s\t%s\tF%s %s %s\t%s\n' "$unidade" "$(date -Is)" "$frente" "$F57_PERFIL" "$etapa" "$$" >> "$fila"
}

limpar() {
  flock -x 9
  awk -F '\t' -v chave="$unidade" '$2 != chave' "$fila" > "$fila.$unidade"
  mv "$fila.$unidade" "$fila"
}

registrar 9>"$fila.lock"
trap 'limpar 9>"$fila.lock"' EXIT
trap 'exit 143' TERM
trap 'exit 130' INT

taskset -c "$F57_CPUS" xvfb-run -a -e "$TMPDIR/xvfb.err" -s '-screen 0 2800x1800x24 -nolisten tcp' \
  taskset -c 28 node "$aqui/$etapa.mjs" "$@"
