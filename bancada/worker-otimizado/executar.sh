#!/usr/bin/bash
set -euo pipefail
aqui=$(cd "$(dirname "$0")" && pwd)
export F52_REPO=$(git -C "$aqui" rev-parse --show-toplevel)
export F52_CANDIDATO=${F52_CANDIDATO:-316d0cf}
export F52_PERFIL=${1:?Use software ou rtx}
etapa=${2:?Use aa, pixel, ciclo, tempo, fisica ou serie}
if [[ $etapa == tempo ]]; then export F52_MS=20000; fi
saida=${3:?Informe um diretório exclusivo para esta tomada}
shift 3
mkdir -p "$saida"
export F46_TEMP=$(cd "$saida" && pwd)
export TMPDIR="$F46_TEMP"
export F52_FILA="$HOME/liderancas/carga.tsv"
export F46_ESCOPO="gude-f55-$F52_PERFIL-$etapa-$$"
export F46_CHROMIUM=${F46_CHROMIUM:-"$HOME/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome"}
export F52_BROWSER_CPUS=20-27
if [[ $F52_PERFIL == rtx ]]; then
  export F46_ESCOPO="gude-f55-rtx-$$"
  export F52_BROWSER_CPUS=4-11
  export F52_INTERVALO_RTX=${F52_INTERVALO_RTX:-200}
fi
fila="$HOME/liderancas/carga.tsv"
carga_abaixo_60() {
  awk 'NR == 1 { exit !($1 < 60) }' /proc/loadavg
}
registrar() {
  flock -x 9
  if ! carga_abaixo_60; then
    echo 'A carga média do último minuto está em 60 ou mais.' >&2
    return 1
  fi
  if awk -F '\t' '$1 == "gude" { encontrado=1 } END { exit !encontrado }' "$fila"; then
    echo 'Já existe uma carga da F52 registrada.' >&2
    return 1
  fi
  if [[ $F52_PERFIL == rtx ]]; then
    if rg -q '^[^\t]+\tgude-f(51|53)-' "$fila"; then
      echo 'A F51 ou a F53 está registrada na fila.' >&2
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

if [[ $etapa == pagina ]]; then
  mkdir -p "$F46_TEMP/pagina"
  git -C "$F52_REPO" archive ca84af3 | tar -x -C "$F46_TEMP/pagina"
  export F55_PAGINA="$F46_TEMP/pagina" CHROMIUM="$aqui/chromium.sh"
  export PLAYWRIGHT_MODULE="$HOME/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright-core"
  if [[ $F52_PERFIL == rtx ]]; then export CHROMIUM_GPU=vulkan; fi
  F46_ESCOPO="$F46_ESCOPO-pagina" taskset -c 2 xvfb-run -a -s '-screen 0 2800x1800x24 -nolisten tcp' \
    node "$aqui/pagina-servidor.mjs"
  exit
fi

if [[ $etapa == editor ]]; then
  cd "$F52_REPO"
  export F55_PERFIL="$F52_PERFIL" F55_CPUS="$F52_BROWSER_CPUS" F42_TEMP="$F46_TEMP"
  export F42_SCOPE="$F46_ESCOPO-editor" F42_BASE=0741412 F42_GESTOS=peca F42_N=200
  export F42_CHROMIUM="$F46_CHROMIUM"
  for F49_DPR in 1 2; do
    export F49_DPR
    for F49_CUSTO in 2 9; do
      export F49_CUSTO
      if [[ $F49_CUSTO == 2 ]]; then export F42_CASOS=longe,mista,recorte,choque,campo,largura,encontro
      else export F42_CASOS=longe,mista,choque,encontro; fi
      taskset -c 2 xvfb-run -a -s '-screen 0 2800x1800x24 -nolisten tcp' \
        node "$aqui/editor/medir.mjs" prova "$F46_TEMP/editor-$F49_DPR-$F49_CUSTO.jsonl" "$F52_CANDIDATO"
    done
  done
  exit
fi

if [[ $etapa == fisica ]]; then
  mkdir -p "$F46_TEMP"/{apoio,base,candidata}
  git -C "$F52_REPO" archive d7d9966 bancada | tar -x -C "$F46_TEMP/apoio"
  git -C "$F52_REPO" archive 0741412 | tar -x -C "$F46_TEMP/base"
  git -C "$F52_REPO" archive "$F52_CANDIDATO" | tar -x -C "$F46_TEMP/candidata"
  for sufixo in '' -extra -estresse -queda; do
    taskset -c 2 node "$F46_TEMP/apoio/bancada/conferir.mjs" comparar "$F46_TEMP/candidata" "$F46_TEMP/apoio/bancada/referencia-d2f2987$sufixo.json"
  done
  exit
fi

cp "$aqui/medir.mjs" "$aqui/chromium.sh" "$F46_TEMP"
git -C "$F52_REPO" show 57958d7:bancada/worker-rtx/pagina.mjs > "$F46_TEMP/pagina.mjs"
navegar() {
  local parte=$1 display=188
  shift
  [[ $parte != tempo ]] || display=221
  F46_ESCOPO="$F46_ESCOPO-$parte" taskset -c "$F52_BROWSER_CPUS" \
    xvfb-run -a -n "$display" -e "$F46_TEMP/xvfb-$parte.err" -s '-screen 0 2800x1800x24 -nolisten tcp' \
    taskset -c 2 node "$F46_TEMP/medir.mjs" "$parte" "$@"
}
if [[ $etapa == serie ]]; then
  navegar pixel > "$F46_TEMP/$F52_PERFIL.jsonl"
  until carga_abaixo_60; do sleep 5; done
  navegar tempo > "$F46_TEMP/tempo-$F52_PERFIL.jsonl"
else
  navegar "$etapa" "$@"
fi
