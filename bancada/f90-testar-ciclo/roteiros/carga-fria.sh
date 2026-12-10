#!/usr/bin/bash
set -euo pipefail
pasta=/tmp/gude-f90-prova
"$pasta/medir.sh" carga-fria-1 --so-carga "$pasta/base" "$pasta/base" "$pasta/candidata"
"$pasta/medir.sh" diagnosticos --so-diagnostico "$pasta/base" "$pasta/candidata"
python "$pasta/conferir-carga.py"
