#!/usr/bin/bash
set -euo pipefail
raiz=${F87_TMP:?}
caso='^cima4-normal-dpr1-w[01]$'
env F87_MODULOS=f79-variantes F79_PARES=4 F79_WORKERS=0,1 \
  bash "$raiz/roteiros/navegador.sh" isolamento-software b b47d3df "$caso"
