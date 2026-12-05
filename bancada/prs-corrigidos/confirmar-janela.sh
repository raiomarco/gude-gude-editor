#!/usr/bin/bash
set -euo pipefail
: "${F45_TEMP:?Informe uma pasta de saída}"
: "${PLAYWRIGHT_CORE:=$HOME/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright-core/index.mjs}"
: "${F34_CHROMIUM:=$HOME/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome}"
aqui=$(cd "$(dirname "$0")" && pwd)
pasta="$F45_TEMP/janela"
cpus=${F45_JANELA_CPUS:-4-11}
mkdir -p "$pasta"
git archive d7d9966 bancada/queda bancada/pistas-estresse/tudo-caro.json | tar -x -C "$pasta"
git show 4b13b147:bancada/queda/cadencia-sombra.mjs > "$pasta/cadencia.mjs"
patch -s "$pasta/cadencia.mjs" "$aqui/janela.patch"
patch -s "$pasta/bancada/queda/cadencia-sombra-pagina.mjs" "$aqui/raf.patch"
git show 4a8b7bd:bancada/pc-fraco/chromium.sh | sed 's/gude-f34-/gude-f45-janela-/' > "$pasta/chromium.sh"
chmod +x "$pasta/chromium.sh"
export GUDE_F45_APOIO="$pasta" CHROMIUM="$pasta/chromium.sh" GUDE_JANELA=1
export PLAYWRIGHT="${PLAYWRIGHT_CORE%/*}" F34_TEMP="$pasta" F34_BIN="$F34_CHROMIUM" F34_PERFIL="$$" F34_CPUS="$cpus"
fila=~/liderancas/carga.tsv
chave="gude-f45-janela-$$"
(
  flock -x 9
  printf 'gude\t%s\t%s\tF45 janela Chromium %s, Node 2, PID %s\n' "$chave" "$(date -u -Is)" "$cpus" "$$" >> "$fila"
) 9>"$fila.lock"
limpar() { flock -x "$fila.lock" sed -i "/^gude[[:space:]]$chave[[:space:]]/d" "$fila"; }
trap limpar EXIT
trap 'exit 130' INT
trap 'exit 143' TERM
TMPDIR="$pasta" taskset -c "$cpus" xvfb-run -a -s '-screen 0 2800x1800x24 -nolisten tcp' taskset -c 2 node "$pasta/cadencia.mjs" \
  --base 0741412 --pistas tudo-caro,cima4 --vistas toda,segue --bolinhas 1000 \
  --repeticoes 4 --quadros 180 --navegador raf --lados base,aa,sombra-corrigida,rampa-corrigida \
  --saida "$F45_TEMP/janela.jsonl"
