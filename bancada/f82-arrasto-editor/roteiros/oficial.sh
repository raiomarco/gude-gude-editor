#!/usr/bin/bash
set -euo pipefail
pasta=$(cd "$(dirname "$0")" && pwd)/f81
sha=$1
pagina=$2
status=0
etapa() {
  local nome=$1 codigo=0
  shift
  printf 'início %s %s\n' "$nome" "$(date -Is)"
  "$@" || codigo=$?
  printf 'fim %s %s saída=%s\n' "$nome" "$(date -Is)" "$codigo"
  if [[ $codigo != 0 ]]; then status=1; fi
}

etapa fisica bash "$pasta/suite-f81.sh" "$sha" "$pagina" fisica
for perfil in b a; do
  etapa "editor-$perfil" bash "$pasta/rodar-f81.sh" editor-f82 "$sha" "$perfil"
done
for perfil in a b c; do
  etapa "ganho-$perfil" bash "$pasta/rodar-f81.sh" ganho-f82 "$sha" "$perfil"
done
for raster in b rtx; do
  etapa "r5-$raster" bash "$pasta/rodar-f81.sh" r5 "$sha" "$raster"
done
etapa pagina bash "$pasta/rodar-pagina.sh" "$pagina"
for raster in b rtx; do
  etapa "f73-$raster" bash "$pasta/rodar-f81.sh" f73 "$sha" "$raster"
done
for perfil in a b c; do
  etapa "corrida-$perfil" bash "$pasta/rodar-f81.sh" corrida "$sha" "$perfil"
done
exit "$status"
