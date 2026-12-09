#!/usr/bin/bash
set -euo pipefail
raiz=${F87_TMP:?}
export F87_MODULOS=f79-qualificar F79_PARES=4 F79_WORKERS=0,1
filtro='^cima4-normal-dpr1-w[01]$'
bash "$raiz/roteiros/navegador.sh" reteste-software b b47d3df "$filtro"
