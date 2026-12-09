#!/usr/bin/bash
set -euo pipefail
pasta=$(cd "$(dirname "$0")" && pwd)
# O segundo rótulo carrega o mesmo código do primeiro. A série mede a variação
# de servir a mesma árvore duas vezes, com o A/A registrado a cada par.
export F84_ETIQUETA=identidade F84_QUADROS=24 F84_FILTRO='^(cima4-queda-dpr1-w1|tudo-caro-queda-dpr2-w1)$'
bash "$pasta/desempenho-f84.sh" fbe8957 a b
