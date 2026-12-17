#!/usr/bin/bash
# Recupera dois RGBA que o trio inicial descartou por unanimidade.
set -euo pipefail
cd "$1"
capturar() {
  local serie=$1 caso=$2 indice=$3 hash=$4
  if ! compgen -G "visual/e/rgba/$hash-*" > /dev/null; then
    while ! awk '{exit ($1>60)}' /proc/loadavg; do timeout 30 sleep 30 || true; done
    python3 -I r/controles.py "$PWD/visual" "$serie" "$caso" "$indice" 3 0
  fi
  gzip -dc visual/e/rgba/"$hash"-*.rgba.gz | sha256sum | grep -F "$hash"
}
capturar r5-rtx-2-9-w1 editor/zoom/9 57 d056817964131a189f3062a4ed34ac3de5eaceebd086c8747e099ec6bd8ea0b9
capturar f73-rtx-2-2-w0 cima4-normal-2-1920x1080 19 33241d2a1d4041cdf53f63b7d39a7639436069b6e90a80940de699e5f86fa38a
