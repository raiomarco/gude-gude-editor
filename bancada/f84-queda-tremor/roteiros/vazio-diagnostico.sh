#!/usr/bin/bash
set -euo pipefail
pasta=$(cd "$(dirname "$0")" && pwd)/f81
export F73_CHROMIUM="$HOME/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome"
export F73_CPUS=20-27 F73_TAMANHOS=1280x720 F73_DPRS=2 F73_PROVA_PISO_OCUPADO=1
export F73_REFERENCIA="$pasta/ref-b.jsonl" F73_CAPTURAR=78
for ideia in original base vazio vazio-dpr1; do
  case "$ideia" in
    original) sha=a174470; export F73_SEM_WORKER=candidata ;;
    base) sha=fbe8957; unset F73_SEM_WORKER ;;
    *) sha=$(cat "$pasta/../../$ideia.sha") ;;
  esac
  export F73_SCOPE="$R5B_UNIDADE-$ideia"
  printf '%s %s %s\n' "$(date -Is)" "$ideia" "$sha"
  taskset -c 20-27 xvfb-run -a -s '-screen 0 2800x1800x24 -nolisten tcp' \
    taskset -c 28 node "$pasta/3d/medir-paralelo.mjs" prova b "$sha" '^cima4-queda-2$' \
    > "$pasta/evidencias/controle-vazio-$ideia.jsonl" || printf 'Divergência em %s\n' "$ideia"
  if [[ -f "$TMPDIR/candidata-cima4-queda-2-1280x720.png" ]]; then
    mv "$TMPDIR/candidata-cima4-queda-2-1280x720.png" "$TMPDIR/captura-$ideia.png"
  fi
done
