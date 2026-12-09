#!/usr/bin/bash
set -euo pipefail
pasta=$(cd "$(dirname "$0")" && pwd)
sha=$1
printf 'física %s\n' "$(date -Is)"
bash "$pasta/fisica-f84.sh" "$sha" > "$pasta/f81/evidencias/fisica.log"
printf 'bateria com seis cortes %s\n' "$(date -Is)"
F84_ETIQUETA=contagem F84_CONTAGEM=sombra-precisa F84_RASTERS=b F84_WORKERS=w1 F84_CUSTOS=2 \
  bash "$pasta/extra-f84.sh" "$sha"
