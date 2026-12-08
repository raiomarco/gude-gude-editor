#!/usr/bin/bash
set -euo pipefail
sha=${1:?Informe o SHA}
pasta=$(cd "$(dirname "$0")" && pwd)
export R5_TMP="$pasta"
export R5_CHROMIUM="$HOME/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome"
export F73_CHROMIUM="$R5_CHROMIUM"
export F73_PARES=3 F73_MS=2500

sed \
  -e 's/const base = "a174470", v27 = base;/const base = "8f90a09", v27 = "a174470";/' \
  -e 's/\["candidata", "otimizado"\].includes(id)/["base", "aa", "candidata", "otimizado"].includes(id)/' \
  "$pasta/3d/medir.mjs" > "$pasta/3d/medir-vs-otimizado.mjs"

export R5_CPUS=20-27
export F73_CPUS=20-27
export R5_SCOPE="$R5B_UNIDADE-b-v29-chromium"
export F73_SCOPE="$R5_SCOPE"
taskset -c 20-27 xvfb-run -a -s '-screen 0 2800x1800x24 -nolisten tcp' \
  taskset -c 28 node "$pasta/3d/medir.mjs" janela b "$sha" 'cima4-.*-1|tudo-caro-queda-1' \
  > "$pasta/medida-ganho-b-vs-v29.jsonl"

export R5_SCOPE="$R5B_UNIDADE-b-otim-chromium"
export F73_SCOPE="$R5_SCOPE"
taskset -c 20-27 xvfb-run -a -s '-screen 0 2800x1800x24 -nolisten tcp' \
  taskset -c 28 node "$pasta/3d/medir-vs-otimizado.mjs" janela b "$sha" 'cima4-.*-1|tudo-caro-queda-1' \
  > "$pasta/medida-ganho-b-vs-8f90a09.jsonl"

export R5_CPUS=4-11
export F73_CPUS=4-11
export R5_SCOPE="$R5B_UNIDADE-rtx-otim-chromium"
export F73_SCOPE="$R5_SCOPE"
taskset -c 4-11 xvfb-run -a -s '-screen 0 2800x1800x24 -nolisten tcp' \
  taskset -c 28 node "$pasta/3d/medir-vs-otimizado.mjs" janela rtx "$sha" 'cima4-.*-1|tudo-caro-queda-1' \
  > "$pasta/medida-ganho-rtx-vs-8f90a09.jsonl"
