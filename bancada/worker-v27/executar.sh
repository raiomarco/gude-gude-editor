#!/usr/bin/bash
set -euo pipefail
aqui=$(cd "$(dirname "$0")" && pwd)
export F52_REPO=$(git -C "$aqui" rev-parse --show-toplevel)
export F52_CANDIDATO=${F52_CANDIDATO:-b1aacce3f223b47ab5a03c787966c947ba7f4403}
export F52_PERFIL=${1:?Use software ou rtx}
etapa=${2:?Use aa, pixel, ciclo, tempo ou fisica}
saida=${3:?Informe um diretório exclusivo para esta tomada}
shift 3
mkdir -p "$saida"
export F46_TEMP=$(cd "$saida" && pwd)
export TMPDIR="$F46_TEMP"
export F46_ESCOPO="gude-f52-$F52_PERFIL-$etapa-$$"
export F46_CHROMIUM=${F46_CHROMIUM:-"$HOME/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome"}
export F52_BROWSER_CPUS=29-31
if [[ $F52_PERFIL == rtx ]]; then
  export F52_BROWSER_CPUS=4-11
  export F52_INTERVALO_RTX=${F52_INTERVALO_RTX:-200}
fi
fila="$HOME/liderancas/carga.tsv"
registrar() {
  flock -x 9
  if ! awk 'NR == 1 { exit !($1 < 60) }' /proc/loadavg; then
    echo 'A carga média do último minuto está em 60 ou mais.' >&2
    return 1
  fi
  if rg -q '^[^\t]+\tgude-f52-' "$fila"; then
    echo 'Já existe uma carga da F52 registrada.' >&2
    return 1
  fi
  if [[ $F52_PERFIL == rtx ]]; then
    if rg -q 'gude-f51' "$fila"; then
      echo 'A F51 está registrada na fila.' >&2
      return 1
    fi
    read -r inicio fim < "${F52_LIBERACAO_RTX:?Execute observar-rtx.sh antes de iniciar a RTX}"
    fimEpoch=$(date -d "$fim" +%s)
    decorrido=$(( fimEpoch - $(date -d "$inicio" +%s) ))
    idade=$(( $(date +%s) - fimEpoch ))
    if (( decorrido < 600 )); then
      echo 'A observação da fila precisa cobrir dez minutos.' >&2
      return 1
    fi
    if (( idade < 0 || idade > 60 )); then
      echo 'Observe a fila novamente antes de iniciar a RTX.' >&2
      return 1
    fi
  fi
  printf 'gude\t%s\t%s\tF52 %s %s\t%s\n' \
    "$F46_ESCOPO" "$(date -Is)" "$F52_PERFIL" "$etapa" "$$" >> "$fila"
}
limpar() {
  flock -x 9
  awk -F '\t' -v chave="$F46_ESCOPO" '$2 != chave' "$fila" > "$fila.$F46_ESCOPO"
  mv "$fila.$F46_ESCOPO" "$fila"
}
registrar 9>"$fila.lock"
trap 'limpar 9>"$fila.lock"' EXIT
trap 'exit 143' TERM
trap 'exit 130' INT

if [[ $etapa == fisica ]]; then
  mkdir -p "$F46_TEMP"/{apoio,base,candidata}
  git -C "$F52_REPO" archive d7d9966 bancada | tar -x -C "$F46_TEMP/apoio"
  git -C "$F52_REPO" archive 0741412 | tar -x -C "$F46_TEMP/base"
  git -C "$F52_REPO" archive "$F52_CANDIDATO" | tar -x -C "$F46_TEMP/candidata"
  for modulo in fisica.js blocos.js rapier2d-compat-0.14.0.es.js; do
    cmp "$F46_TEMP/base/$modulo" "$F46_TEMP/candidata/$modulo"
  done
  for sufixo in '' -extra -estresse -queda; do
    taskset -c 19 node "$F46_TEMP/apoio/bancada/conferir.mjs" comparar "$F46_TEMP/candidata" "$F46_TEMP/apoio/bancada/referencia-d2f2987$sufixo.json"
  done
  exit
fi

cp "$aqui/medir.mjs" "$aqui/chromium.sh" "$F46_TEMP"
git -C "$F52_REPO" show 57958d7:bancada/worker-rtx/pagina.mjs > "$F46_TEMP/pagina.mjs"
taskset -c "$F52_BROWSER_CPUS" xvfb-run -a -n 188 -e "$F46_TEMP/xvfb.err" -s '-screen 0 2800x1800x24 -nolisten tcp' \
  taskset -c 19 node "$F46_TEMP/medir.mjs" "$etapa" "$@"
