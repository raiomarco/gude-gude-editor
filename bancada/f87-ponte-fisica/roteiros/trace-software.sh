#!/usr/bin/bash
set -euo pipefail
raiz=${F87_TMP:?}
export F87_TRACE=1 F87_MODULOS=f79-trace F79_PARES=2 F79_WORKERS=0
bash "$raiz/roteiros/navegador.sh" trace-software b b47d3df '^cima4-normal-dpr1-w0$'
