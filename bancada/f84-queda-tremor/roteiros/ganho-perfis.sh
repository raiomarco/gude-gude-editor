#!/usr/bin/bash
set -euo pipefail
pasta=$(cd "$(dirname "$0")" && pwd)
sha=$1
printf '%s perfis completos para %s\n' "$(date -Is)" "$sha"
export F84_ETIQUETA=perfis F84_QUADROS=24 F84_FILTRO='^(cima4-queda-dpr1-w1|tudo-caro-queda-dpr2-w1)$'
bash "$pasta/desempenho-f84.sh" "$sha" a
F84_MODOS=fita bash "$pasta/desempenho-f84.sh" "$sha" b
bash "$pasta/desempenho-f84.sh" "$sha" c
