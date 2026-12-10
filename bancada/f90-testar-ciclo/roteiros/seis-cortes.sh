#!/usr/bin/bash
set -euo pipefail
pasta=/tmp/gude-f90-prova
source "$pasta/ambiente.sh"
export R5B_UNIDADE="gude-f90-f85-$$"
export F85_RASTERS=b F85_WORKERS=w0
prova="$pasta/f85-exec/prova"
F85_CUSTOS="${F90_CUSTOS:-2 9}" bash "$prova/prova-extra-f85.sh" v29/testar-ciclo "${F90_CORTE:-queda}"
