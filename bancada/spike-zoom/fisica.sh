#!/usr/bin/bash
set -eu

if (($# != 3)); then
  printf 'Uso: %s /caminho/da/v2.7 /caminho/do/candidato /pasta/dos/resultados\n' "$0" >&2
  exit 2
fi

base=$1
candidato=$2
resultados=$3
conferidor="$(dirname "$0")/../conferir.mjs"
carga="$HOME/liderancas/carga.tsv"
registro="gude-spike-fisica-$$"
fechar() {
  flock -x "$carga.lock" sed -i "/^gude-gude[[:space:]]$registro[[:space:]]/d" "$carga"
}
trap fechar EXIT
flock -x "$carga.lock" bash -c 'printf "%s\n" "$2" >> "$1"' carga "$carga" \
  "$(printf 'gude-gude\t%s\t%s\tConferidor da pirâmide (Node 18)\t10\t%s' "$registro" "$(date -u --iso-8601=seconds)" "$$")"

mkdir -p "$resultados"
taskset -c 18 node "$conferidor" gravar-extra "$base" "$resultados/sem-queda.json" --v2 cima4/1000/60 longa/1000/60
taskset -c 18 node "$conferidor" comparar "$candidato" "$resultados/sem-queda.json"
taskset -c 18 node "$conferidor" gravar-queda "$base" "$resultados/com-queda.json"
taskset -c 18 node "$conferidor" comparar "$candidato" "$resultados/com-queda.json"
