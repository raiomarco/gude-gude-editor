#!/usr/bin/bash
set -euo pipefail
perfil=${1:?perfil}
saida=${2:?diretório}
raiz=$(git rev-parse --show-toplevel)
mkdir -p "$saida"
export F42_TEMP=$(cd "$saida" && pwd) TMPDIR="$saida"
export F42_SCOPE="gude-f60-medida-$perfil-$$" F42_N=200 F42_PARES=5
export F42_GESTOS=camera,zoom,selecionar
if [[ $perfil == rtx ]]; then export F60_RTX=1 F60_RENDER_CPU=4 F34_CPUS=4-11 F42_TAXAS=1; else export F60_RENDER_CPU=20 F34_CPUS=20-27 F42_TAXAS=4; fi
fila="$HOME/liderancas/carga.tsv"
registrar() {
  flock -x 9
  awk 'NR == 1 { exit !($1 < 60) }' /proc/loadavg || return 1
  if awk -F '\t' '$1 == "gude" { achou=1 } END { exit !achou }' "$fila"; then echo 'GUDE já tem carga ativa' >&2; return 1; fi
  printf 'gude\t%s\t%s\tF60 medida %s\t%s\n' "$F42_SCOPE" "$(date -Is)" "$perfil" "$$" >> "$fila"
}
limpar() { flock -x 9; awk -F '\t' -v chave="$F42_SCOPE" '$2 != chave' "$fila" > "$fila.$F42_SCOPE"; mv "$fila.$F42_SCOPE" "$fila"; }
registrar 9>"$fila.lock"
trap 'limpar 9>"$fila.lock"' EXIT
trap 'exit 143' TERM
trap 'exit 130' INT
cd "$raiz"
taskset -c "$F34_CPUS" xvfb-run -a -s '-screen 0 2800x1800x24 -nolisten tcp' taskset -c 2 node bancada/editor-otimizado/medir.mjs fita "$F42_TEMP/medidas.jsonl" 6e8594b
