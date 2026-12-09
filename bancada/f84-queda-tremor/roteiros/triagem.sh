#!/usr/bin/bash
set -euo pipefail
pasta=$(cd "$(dirname "$0")" && pwd)/f81
export F73_CHROMIUM="$HOME/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome"
export F73_CPUS=20-27 F73_TAMANHOS=1280x720 F73_DPRS=1,2 F73_PROVA_PISO_OCUPADO=1
export F73_REFERENCIA="$pasta/ref-b.jsonl"
for ideia in "$@"; do
  sha=$(cat "$pasta/../../$ideia.sha")
  export F73_SCOPE="$R5B_UNIDADE-$ideia"
  printf '%s %s %s\n' "$(date -Is)" "$ideia" "$sha"
  taskset -c 20-27 xvfb-run -a -s '-screen 0 2800x1800x24 -nolisten tcp' \
    taskset -c 28 node "$pasta/3d/medir-paralelo.mjs" prova b "$sha" '^(cima4|tudo-caro)-queda-[12]$' \
    > "$pasta/evidencias/triagem-$ideia.jsonl" || printf 'Falhou %s\n' "$ideia"
done
