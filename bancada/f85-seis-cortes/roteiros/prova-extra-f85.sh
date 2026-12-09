#!/usr/bin/bash
set -euo pipefail
pasta=$(cd "$(dirname "$0")" && pwd)/f81
sha=${1:?Informe a revisão}
filtro=${2:-queda}
export F73_CHROMIUM="$HOME/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome"
export F73_TAMANHOS=1280x720 F73_DPRS=1,2 R5B_CONCORRENCIA=1
read -r -a rasters <<< "${F85_RASTERS:-b rtx}"
read -r -a custos <<< "${F85_CUSTOS:-2 9}"
read -r -a workers <<< "${F85_WORKERS:-w0 w1}"
prefixo="$pasta/evidencias/${F85_NOME:-extra}"
falhou=0
for raster in "${rasters[@]}"; do
  if [[ $raster = rtx ]]; then export F73_CPUS=4-11; else export F73_CPUS=20-27; fi
  for custo in "${custos[@]}"; do
    for worker in "${workers[@]}"; do
      unset F73_REFERENCIA
      if [[ -n ${F85_REFERENCIA:-} ]]; then export F73_REFERENCIA="$F85_REFERENCIA"; fi
      if [[ $worker = w0 ]]; then
        export F73_SEM_WORKER=candidata,otimizado
      else
        unset F73_SEM_WORKER
        ref="$prefixo-$raster-w0-$custo.jsonl"
        if [[ -s $ref ]] && jq -es '
          [.[] | select(.tipo=="tomada")] | length==4 and
          all(.[]; all(.aa[]; (.rgba|length)==0 and (.estados|length)==0))' "$ref" > /dev/null; then
          export F73_REFERENCIA="$ref"
        fi
      fi
      export F84_CUSTO=$custo F73_SCOPE="$R5B_UNIDADE-$raster-$worker-$custo"
      printf '%s %s %s %s %s\n' "$(date -Is)" "$raster" "$worker" "$custo" "$sha"
      taskset -c "$F73_CPUS" xvfb-run -a -s '-screen 0 2800x1800x24 -nolisten tcp' \
        taskset -c 28 node "$pasta/3d/medir-f85.mjs" prova "$raster" "$sha" "$filtro" \
        > "$prefixo-$raster-$worker-$custo.jsonl" || falhou=1
    done
  done
done
exit "$falhou"
