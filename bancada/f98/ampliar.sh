#!/usr/bin/bash
set -euo pipefail
t=$1
# As primeiras 300 repetições só precisavam da abertura.
# Complete os 30 controles integrais do lote que revelou a variante no quadro 79.
historico="$t/dados/f73-a-w0-2-tudo-caro-queda-2-1920x1080.json"
test -s "$historico"
bash unidade.sh ampliar-q79 env R6C_TAMANHOS=1920x1080 R6C2_ISOLAR=1 R6C2_HISTORICO="$historico" \
  R6C2_TOMADAS=270 R6C2_LOTE=3 R6C2_LADOS=v27 \
  bash "$t/navegador.sh" "$t" f73 a 0 2 2 '^tudo-caro-queda-2$'
