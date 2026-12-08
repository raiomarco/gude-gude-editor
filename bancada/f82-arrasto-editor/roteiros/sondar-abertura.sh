#!/usr/bin/bash
set -euo pipefail
pasta=$(cd "$(dirname "$0")" && pwd)/f81
saida="$pasta/evidencias"
sha=${1:?Informe o SHA}
tomadas=${2:-120}
export F73_ISOLAR_ABERTURA=1 F73_SEM_WORKER=candidata
export F73_REPRODUCOES_V27="$tomadas" F73_CPUS=4-11
export F73_CHROMIUM="$HOME/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome"
unset F73_REFERENCIA
origem="$pasta/3d/medir-paralelo.mjs"
medidor="$pasta/3d/medir-sonda.mjs"
sed 's/const base = "a174470", v27 = base;/const base = "0e88584", v27 = "a174470";/' "$origem" > "$medidor"
if cmp -s "$origem" "$medidor"; then exit 2; fi
for caso in '1280x720 1' '911x697 2'; do
  read -r F73_TAMANHOS F73_DPRS <<< "$caso"
  export F73_TAMANHOS F73_DPRS
  export F73_SCOPE="$R5B_UNIDADE-$F73_TAMANHOS-chromium"
  arquivo="$saida/sonda-otimizada-$F73_TAMANHOS.jsonl"
  taskset -c 4-11 xvfb-run -a -s '-screen 0 2800x1800x24 -nolisten tcp' \
    taskset -c 28 node "$medidor" abertura rtx "$sha" "^tudo-caro-normal-$F73_DPRS$" > "$arquivo"
  jq -es '.[0] | .base == "0e88584" and .v27 == "a174470"' "$arquivo" >/dev/null
done
