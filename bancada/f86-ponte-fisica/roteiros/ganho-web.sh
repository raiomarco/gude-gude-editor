#!/usr/bin/bash
set -euo pipefail
raiz=${F86_TMP:?Defina a pasta temporária da F86}
export F79_PARES=3 F79_MS=8500 F79_DPRS=1,2 F79_QUEDAS=0,1
filtro='^(cima4-normal-dpr1-w[01]|tudo-caro-queda-dpr2-w[01])$'
for perfil in a b; do
  bash "$raiz/navegador.sh" janela "$perfil" "$1" "$filtro"
done
