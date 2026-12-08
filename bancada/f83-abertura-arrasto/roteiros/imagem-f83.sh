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
  if (( codigo )); then status=1; fi
}
r5_pendente() (
  export R5B_REF="$sha" R5_TMP="$pasta" R5_CPUS=20-27 R5_SCOPE="$R5B_UNIDADE-r5-b-restante"
  export R5_CHROMIUM="$HOME/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome"
  taskset -c 20-27 xvfb-run -a -s '-screen 0 2800x1800x24 -nolisten tcp' \
    taskset -c 28 node "$pasta/bancada/rodada-v2.9/pixels.mjs" software 2 '^f52/cima4/3d ' \
    > "$pasta/evidencias/r5-b-2-restante.jsonl"
)
abertura() (
  local tamanho=$1 dpr=$2 n=${3:-300}
  export F73_CPUS=4-11 F73_TAMANHOS="$tamanho" F73_DPRS="$dpr"
  export F73_SCOPE="$R5B_UNIDADE-abertura-$tamanho" F73_REPRODUCOES_V27="$n"
  export F73_IDS_ABERTURA=candidata F73_SEM_WORKER=candidata F73_PROVA_PISO_OCUPADO=1
  export F73_CHROMIUM="$HOME/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome"
  taskset -c 4-11 xvfb-run -a -s '-screen 0 2800x1800x24 -nolisten tcp' \
    taskset -c 28 node "$pasta/3d/medir-paralelo.mjs" abertura rtx "$sha" "^tudo-caro-normal-$dpr$" \
    > "$pasta/evidencias/abertura-$tamanho-dpr$dpr.jsonl"
)
if [[ $(git rev-parse "$sha") == "$(git rev-parse fbe8957)" ]]; then
  etapa r5-b-restante r5_pendente
else
  etapa r5-b bash "$pasta/rodar-f81.sh" r5 "$sha" b
  for perfil in a b; do
    etapa "editor-$perfil" bash "$pasta/rodar-f81.sh" editor-f82 "$sha" "$perfil" '^1280x720-dpr[12]-w[01]-[29]$'
  done
fi
etapa abertura-1280x720 abertura 1280x720 1
etapa abertura-911x697 abertura 911x697 2
etapa pagina bash "$pasta/rodar-pagina.sh" "$pagina"
etapa r5-rtx bash "$pasta/rodar-f81.sh" r5 "$sha" rtx
for raster in rtx b; do
  etapa "f73-$raster" bash "$pasta/rodar-f81.sh" f73 "$sha" "$raster"
done
exit "$status"
