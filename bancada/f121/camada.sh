#!/usr/bin/bash
set -euo pipefail
t=$1 a=$2
mkdir -p "$t/pistas" "$t/camadas"
cp bancada/pistas-{teste,estresse}/*.json visual/portal-bumper-v295.json pistas/
export TMPDIR="$t/visual/tmp" F73_CHROMIUM="$t/chrome-linux64/chrome" F73_CPUS=8-15 F73_LAUNCHER="$t/visual/f/chromium.sh"
for p in rtx sw; do
  if [[ $p = rtx ]]; then export VK_DRIVER_FILES=/usr/share/vulkan/icd.d/nvidia_icd.json; else unset VK_DRIVER_FILES; fi
  while read -r id ok n resto; do
    [[ $ok = true ]]
    log="camadas/$p-$id.json"
    if [[ -s $log ]]; then continue; fi
    while ! awk '{exit ($1>60)}' /proc/loadavg; do sleep 15; done
    export F73_SCOPE=gude-f121-camada-chromium-$$-$RANDOM
    echo "$(date -Is) $p $id"
    xvfb-run -a -s '-screen 0 2800x1800x24 -nolisten tcp' taskset -c 15 node "$a/camada.mjs" "$t/base" "$p" "$id" > "$log.part" </dev/null
    jq -e --argjson n "$n" '.pedras==$n and .versao=="159.0.8154.6" and .raster==.canvas and .bytes>0' "$log.part" >/dev/null
    mv "$log.part" "$log"
  done < "$a/dados/pistas.tsv"
done
cat camadas/*.json > "$a/dados/camadas.jsonl"
echo "Camadas OK"
