#!/usr/bin/bash
set -euo pipefail
raiz=${F88_TMP:?}
otimizada=$1
pura=$2
export F79_PARES=${F79_PARES:-3} F79_MS=${F79_MS:-4500}
read -r -a perfis <<< "${F88_PERFIS:-a b}"
for perfil in "${perfis[@]}"; do
  F79_BASE=fbe8957 F79_WORKERS=0,1 bash "$raiz/roteiros/navegador.sh" "otimizada-$perfil" "$perfil" "$otimizada" '^(cima4-normal-dpr1-w[01]|tudo-caro-queda-dpr2-w[01])$'
  F79_BASE=a174470 F79_WORKERS=0 bash "$raiz/roteiros/navegador.sh" "v29-$perfil" "$perfil" "$pura" '^(cima4-normal-dpr1-w0|tudo-caro-queda-dpr2-w0)$'
done
