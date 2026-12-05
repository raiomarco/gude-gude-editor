#!/usr/bin/bash
set -euo pipefail
aqui=$(cd "$(dirname "$0")" && pwd)
case "${1:?Informe preparar, fita ou janela}" in
  preparar)
    pasta=${2:?Informe um diretório temporário vazio}
    mkdir -p "$pasta"/{v27,otimizado}
    git archive 0741412 | tar -x -C "$pasta/v27"
    git archive c346370 | tar -x -C "$pasta/otimizado"
    git archive 96ccda2 bancada/queda bancada/pistas-teste bancada/pistas-estresse/tudo-caro.json | tar -x -C "$pasta"
    git show 4a8b7bd:bancada/pc-fraco/rodar.mjs > "$pasta/janela.mjs"
    cp "$aqui/../desenho-deterministico/quadros.mjs" "$pasta/quadros.mjs"
    patch -s "$pasta/janela.mjs" "$aqui/janela.patch"
    patch -s "$pasta/quadros.mjs" "$aqui/fita.patch"
    node "$aqui/plano.mjs" > "$pasta/plano.json"
    exit
    ;;
  fita) roteiro="$aqui/fita.mjs" ;;
  janela) roteiro="${F34_TEMP:?Informe a pasta preparada}/janela.mjs" ;;
  *) exit 2 ;;
esac
: "${F34_TEMP:?Informe a pasta preparada}"
perfil=${2:?Informe surge, a ou b}
case "$perfil" in
  b) cpus=20-27; cpu_node=28; bloco="software-$1" ;;
  a|surge) cpus=4-11; cpu_node=2; bloco=rtx ;;
  *) exit 2 ;;
esac
export F34_WRAPPER="$aqui/chromium.sh" TMPDIR="$F34_TEMP"
exec "$aqui/carga.sh" "$bloco" taskset -c "$cpus" xvfb-run -a -n "${F51_DISPLAY:-251}" -s '-screen 0 2800x1800x24 -nolisten tcp' \
  taskset -c "$cpu_node" node "$roteiro" "$perfil" "${3:-$F34_TEMP/plano.json}"
