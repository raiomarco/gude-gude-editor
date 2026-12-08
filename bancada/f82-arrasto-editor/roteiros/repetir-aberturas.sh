#!/usr/bin/bash
set -euo pipefail
pasta=$(cd "$(dirname "$0")" && pwd)/f81
saida="$pasta/evidencias"
sha=${1:?Informe o SHA}
tomadas=${2:-120}
export R5_TMP="$pasta" F73_CPUS=4-11
export F73_CHROMIUM="$HOME/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome"
export F73_PROVA_PISO_OCUPADO=1 F73_REPRODUCOES_V27="$tomadas"
export F73_COMPARAR=0e88584 F73_IDS_ABERTURA=v27,extra
unset F73_REFERENCIA
resumo="$saida/reteste-aberturas.jsonl"
atualizado="$saida/reteste-aberturas-atualizado.jsonl"
: > "$atualizado"

while read -r linha; do
  if jq -e '.varianteRepetida' <<< "$linha" >/dev/null; then
    printf '%s\n' "$linha" >> "$atualizado"
    continue
  fi
  IFS=$'\t' read -r id caso tamanho dpr modo < <(jq -r '
    .caso as $id | (.caso | capture("^(?<caso>.+-(?<dpr>[12]))-(?<tam>[0-9]+x[0-9]+)-(?<modo>w[01])$")) as $c |
    [$id, $c.caso, $c.tam, $c.dpr, $c.modo] | @tsv' <<< "$linha")
  export F73_TAMANHOS="$tamanho" F73_DPRS="$dpr"
  unset F73_SEM_WORKER
  if [[ $modo == w0 ]]; then export F73_SEM_WORKER=candidata; fi
  export F73_SCOPE="$R5B_UNIDADE-$id-chromium"
  arquivo="$saida/abertura-mais-$id-$tomadas.jsonl"
  taskset -c 4-11 xvfb-run -a -s '-screen 0 2800x1800x24 -nolisten tcp' \
    taskset -c 28 node "$pasta/3d/medir-paralelo.mjs" abertura rtx "$sha" "^$caso$" > "$arquivo"
  jq -cs --argjson antes "$linha" '
    $antes + {
      controles: ($antes.controles + [ .[] | select(.id=="v27") | .rgba ]),
      otimizada: ($antes.otimizada + [ .[] | select(.id=="extra") | .rgba ])
    } | .hash as $hash | . + { varianteRepetida: (.controles | index($hash) != null) }
  ' "$arquivo" >> "$atualizado"
done < "$resumo"
mv "$atualizado" "$resumo"
