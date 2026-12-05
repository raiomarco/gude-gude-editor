#!/usr/bin/bash
set -euo pipefail
aqui=$(cd "$(dirname "$0")" && pwd)
export F46_TEMP=${1:?Informe o diretório temporário da unidade}
mkdir -p "$F46_TEMP"
shift
export F46_ESCOPO="gude-f47-chromium-$$"
fila="$HOME/liderancas/carga.tsv"
etapa=${1:-}
descricao="Chromium 4–11, Node 2"
[[ $etapa != fisica ]] || descricao="Conferidor, Node 2"
registrar() {
  flock -x 9
  if [[ $etapa != fisica ]] && rg -q 'gude-f45' "$fila"; then
    echo 'GPU reservada pela F45' >&2
    return 1
  fi
  printf 'gude\t%s\t%s\tF47 %s, PID %s\n' "$F46_ESCOPO" "$(date -Is)" "$descricao" "$$" >> "$fila"
}
limpar() {
  flock -x 9
  awk -F '\t' -v chave="$F46_ESCOPO" '$2 != chave' "$fila" > "$fila.$F46_ESCOPO"
  mv "$fila.$F46_ESCOPO" "$fila"
}
registrar 9>"$fila.lock"
trap 'limpar 9>"$fila.lock"' EXIT
trap 'exit 143' TERM
trap 'exit 130' INT

if [[ ${1:-} == fisica ]]; then
  mkdir -p "$F46_TEMP"/{apoio,v27}
  git -C "$aqui/../.." archive bancada-2.7 bancada | tar -x -C "$F46_TEMP/apoio"
  git -C "$aqui/../.." archive 0741412 | tar -x -C "$F46_TEMP/v27"
  for modulo in fisica.js blocos.js rapier2d-compat-0.14.0.es.js; do
    cmp "$F46_TEMP/v27/$modulo" "$aqui/../../$modulo"
  done
  for nome in base extra estresse queda; do
    ref=referencia-d2f2987.json
    [[ $nome == base ]] || ref="referencia-d2f2987-$nome.json"
    taskset -c 2 node "$F46_TEMP/apoio/bancada/conferir.mjs" comparar "$aqui/../.." "$F46_TEMP/apoio/bancada/$ref"
  done
  exit
fi

export F46_CHROMIUM=${F46_CHROMIUM:-"$HOME/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome"}
taskset -c 4-11 xvfb-run -a -n "${F46_TELA_X11:-147}" -e "$F46_TEMP/xvfb-$etapa.err" -s '-screen 0 2800x1800x24 -nolisten tcp' \
  taskset -c 2 node "$aqui/medir.mjs" "$@"
