#!/usr/bin/bash
set -euo pipefail
pasta=$(cd "$(dirname "$0")" && pwd)
filtro='^(cima4-queda-2|tudo-caro-queda-1)$'
rodar() {
  local nome=$1 igualar=$2
  shift 2
  until F85_MAX_SEC=480 "$pasta/lancar-f85.sh" "$nome" env F85_NOME="$nome"     F85_RASTERS=rtx F85_WORKERS=w0 F85_CUSTOS=2 F85_IGUALAR_CAMERA="$igualar" "$@"     bash "$pasta/prova-extra-f85.sh" fbe8957 "$filtro"; do sleep 10; done
  until ! systemctl --user is-active --quiet "gude-f85-$nome.service"; do sleep 2; done
  systemctl --user reset-failed "gude-f85-$nome.service" 2>/dev/null || true
}
node "$pasta/preparar-camera-f85.mjs" "$pasta/f81/3d"
rodar camera-bruta 0
ref="$pasta/f81/evidencias/camera-bruta-rtx-w0-2.jsonl"
jq -es '[.[]|select(.tipo=="tomada")] | length==2 and all(.[]; all(.aa[]; (.rgba|length)==0 and (.estados|length)==0))' "$ref" > /dev/null
rodar camera-congelada 1 F85_REFERENCIA="$ref"
F85_PERSISTIR_CAMERA=1 node "$pasta/preparar-camera-f85.mjs" "$pasta/f81/3d"
rodar camera-gancho-antigo 0 F85_REFERENCIA="$ref"
node "$pasta/preparar-camera-f85.mjs" "$pasta/f81/3d"
