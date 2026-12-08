#!/usr/bin/bash
set -euo pipefail
pasta=$(cd "$(dirname "$0")" && pwd)
saida="$pasta/f81/evidencias"
export F73_COMPARAR=0e88584 F73_IDS_ABERTURA=extra F73_REPRODUCOES_V27=220 F73_CPUS=4-11
export F73_CHROMIUM="$HOME/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome"
unset F73_REFERENCIA

while read -r linha; do
  IFS=$'\t' read -r id caso tamanho dpr hashes < <(jq -r '
    . as $r | (.caso | capture("^(?<caso>.+-(?<dpr>[12]))-(?<tam>[0-9]+x[0-9]+)-w0$")) as $c |
    [$r.caso, $c.caso, $c.tam, $c.dpr, ([$r.controles[0], $r.hash] | join(","))] | @tsv
  ' <<< "$linha")
  export F73_TAMANHOS="$tamanho" F73_DPRS="$dpr" F82_CAPTURAS="$hashes"
  export F73_SCOPE="$R5B_UNIDADE-$id-chromium"
  taskset -c 4-11 xvfb-run -a -s '-screen 0 2800x1800x24 -nolisten tcp' \
    taskset -c 28 node "$pasta/f81/3d/medir-captura.mjs" abertura rtx 51c7a4b "^$caso$" \
    > "$saida/captura-$id.jsonl"
  taskset -c 28 node "$pasta/diff-capturas.mjs" "$pasta/f81" "$id" "$tamanho" "$dpr" "$hashes"
done < "$saida/reteste-aberturas.jsonl"
