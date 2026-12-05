#!/usr/bin/bash
set -euo pipefail

raiz=$(git -C "$(dirname "$0")" rev-parse --show-toplevel)
saida=$(realpath -m "${1:?Informe a pasta de saída e as duas revisões}")
shift
if (($# != 2)); then
  printf '%s\n' 'Informe as revisões dos caminhos e dos turbos.' >&2
  exit 1
fi
mkdir -p "$saida"

carga="$HOME/liderancas/carga.tsv"
registro="gude-fisica-f33-$$"
fechar() {
  flock -x "$carga.lock" sed -i "/^gude-gude[[:space:]]$registro[[:space:]]/d" "$carga"
}
trap fechar EXIT
flock -x "$carga.lock" bash -c 'printf "%s\n" "$2" >> "$1"' carga "$carga" \
  "$(printf 'gude-gude\t%s\t%s\tF33: conferidor de física, Node 21\t20\t%s' "$registro" "$(date --iso-8601=seconds)" "$$")"

pastaDaRevisao() {
  git -C "$raiz" rev-parse --verify "$1^{commit}"
}
base=$(pastaDaRevisao 0741412)
alvos=()
for revisao in "$@"; do alvos+=("$(pastaDaRevisao "$revisao")"); done
for revisao in "$base" "${alvos[@]}"; do
  mkdir "$saida/$revisao"
  git -C "$raiz" archive "$revisao" | tar -x -C "$saida/$revisao"
done

conferir=(taskset -c 21 node "$raiz/bancada/conferir.mjs")
"${conferir[@]}" gravar-queda "$saida/$base" "$saida/referencia-queda.json"
"${conferir[@]}" gravar "$saida/$base" "$saida/referencia-normal.json" --v2

for revisao in "${alvos[@]}"; do
  for tipo in queda normal; do
    printf '\n%s · %s\n' "$revisao" "$tipo"
    "${conferir[@]}" comparar "$saida/$revisao" "$saida/referencia-$tipo.json"
  done
done
