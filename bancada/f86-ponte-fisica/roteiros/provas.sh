#!/usr/bin/bash
set -euo pipefail
raiz=${F86_TMP:?Defina a pasta temporária da F86}
roteiro="$raiz/prova"
e="$roteiro/f81/evidencias"
base=origin/aud/f85-seis-cortes
ref="$raiz/controles-seis"
mkdir -p "$ref"
export R5B_UNIDADE="gude-f86-provas-$$"
status=0
etapa() {
  local nome=$1 codigo=0
  shift
  printf 'início %s %s\n' "$nome" "$(date -Is)"
  "$@" || codigo=$?
  printf 'fim %s %s saída=%s\n' "$nome" "$(date -Is)" "$codigo"
  if (( codigo )); then status=1; fi
}
sha=$1
pagina=$2
etapa fisica-otimizada bash "$roteiro/fisica-f84.sh" "$sha" > "$e/fisica.log"
etapa fisica-v29-worker bash "$raiz/fisica.sh" "$raiz/arvore-v29" worker > "$e/fisica-v29.log"
for raster in rtx b; do
  for custo in 2 9; do
    arquivo="$ref/extra-$raster-w0-$custo.jsonl"
    git show "$base:bancada/f85-seis-cortes/evidencias/extra-$raster-w0-$custo.jsonl.gz" | gzip -dc > "$arquivo"
    etapa "seis-cortes-$raster-$custo" env F85_RASTERS="$raster" F85_CUSTOS="$custo" F85_REFERENCIA="$arquivo" \
      bash "$roteiro/prova-extra-f85.sh" "$sha"
  done
done
for raster in rtx b; do
  cmp "$roteiro/f81/ref-$raster.jsonl" <(git show "origin/aud/otimizado-2.9:bancada/otimizado-2.9/f73-app-$raster.jsonl.gz" | gzip -dc)
  etapa "f73-$raster" bash "$roteiro/f81/rodar-f81.sh" f73 "$sha" "$raster"
done
for perfil in a b; do
  etapa "editor-$perfil" bash "$roteiro/f81/rodar-f81.sh" editor-f82 "$sha" "$perfil" '^1280x720-dpr[12]-w[01]-[29]$'
done
etapa pagina-2 env F84_PAGINA_CUSTOS=2 bash "$roteiro/f81/rodar-pagina.sh" "$pagina"
etapa pagina-9 env F84_PAGINA_CUSTOS=9 F84_PAGINA_SUFIXO=-9 bash "$roteiro/f81/rodar-pagina.sh" "$pagina"
for raster in rtx b; do
  etapa "pagina-seis-cortes-$raster" env R5B_PAGES="$pagina" F85_NOME=seis-pagina \
    F85_RASTERS="$raster" F85_CUSTOS=2 F85_WORKERS=w0 F85_REFERENCIA="$ref/extra-$raster-w0-2.jsonl" \
    bash "$roteiro/prova-extra-f85.sh" "$sha" '^(cima4-queda-2|tudo-caro-queda-1)$'
done
export F84_R5_CONTROLES="$roteiro/f81/referencias-r5"
for entrada in 1:rtx 1:b 2:rtx 2:b; do
  dpr=${entrada%:*}
  raster=${entrada#*:}
  etapa "r5-$raster-$dpr" env F84_R5_DPRS="$dpr" bash "$roteiro/f81/rodar-f81.sh" r5 "$sha" "$raster"
done
exit "$status"
