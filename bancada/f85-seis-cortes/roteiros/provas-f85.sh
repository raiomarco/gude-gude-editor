#!/usr/bin/bash
set -euo pipefail
pasta=$(cd "$(dirname "$0")" && pwd)
sha=${1:?Informe a revisão}
pagina=${2:?Informe a revisão da página}
status=0
etapa() {
  local nome=$1 codigo=0
  shift
  printf 'início %s %s\n' "$nome" "$(date -Is)"
  "$@" || codigo=$?
  printf 'fim %s %s saída=%s\n' "$nome" "$(date -Is)" "$codigo"
  if (( codigo )); then status=1; fi
}
etapa fisica bash "$pasta/fisica-f84.sh" "$sha" > "$pasta/f81/evidencias/fisica.log"
etapa seis-cortes bash "$pasta/prova-extra-f85.sh" "$sha"
for raster in rtx b; do
  cmp "$pasta/f81/ref-$raster.jsonl" <(git show "origin/aud/otimizado-2.9:bancada/otimizado-2.9/f73-app-$raster.jsonl.gz" | gzip -dc)
  etapa "f73-$raster" bash "$pasta/f81/rodar-f81.sh" f73 "$sha" "$raster"
done
for perfil in a b; do
  etapa "editor-$perfil" bash "$pasta/f81/rodar-f81.sh" editor-f82 "$sha" "$perfil" '^1280x720-dpr[12]-w[01]-[29]$'
done
etapa pagina-2 env F84_PAGINA_CUSTOS=2 bash "$pasta/f81/rodar-pagina.sh" "$pagina"
etapa pagina-9 env F84_PAGINA_CUSTOS=9 F84_PAGINA_SUFIXO=-9 bash "$pasta/f81/rodar-pagina.sh" "$pagina"
for raster in rtx b; do
  etapa "pagina-seis-cortes-$raster" env R5B_PAGES="$pagina" F85_NOME=seis-pagina \
    F85_RASTERS="$raster" F85_CUSTOS=2 F85_WORKERS=w0 \
    F85_REFERENCIA="$pasta/f81/evidencias/extra-$raster-w0-2.jsonl" \
    bash "$pasta/prova-extra-f85.sh" "$sha" '^(cima4-queda-2|tudo-caro-queda-1)$'
done
export F84_R5_CONTROLES="$pasta/f81/referencias-r5"
for entrada in 1:rtx 1:b 2:rtx 2:b; do
  dpr=${entrada%:*}
  raster=${entrada#*:}
  etapa "r5-$raster-$dpr" env F84_R5_DPRS="$dpr" bash "$pasta/f81/rodar-f81.sh" r5 "$sha" "$raster"
done
exit "$status"
