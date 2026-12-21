#!/bin/bash
set -eu
raiz=$(git rev-parse --show-toplevel)
cd "$raiz"
export F134_BASE=${F134_BASE:-/tmp/gude-f134-base}
export F134_ALVO=${F134_ALVO:-/tmp/gude-f134-impl}
candidata=$(git -C "$F134_ALVO" rev-parse HEAD)
bash bancada/f134/carga.sh mescla bash bancada/f134/mescla.sh "$candidata"
bash bancada/f134/carga.sh fisica bash bancada/f134/fisica.sh "$F134_ALVO"
bash bancada/f134/carga.sh imagem node bancada/f134/prova.mjs imagem
bash bancada/f134/carga.sh ganho node bancada/f134/prova.mjs ganho