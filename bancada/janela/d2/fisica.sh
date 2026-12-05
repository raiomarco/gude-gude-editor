#!/usr/bin/bash
set -euo pipefail

raiz=$(git -C "$(dirname "$0")" rev-parse --show-toplevel)
saida=$(realpath -m "${1:?Informe a pasta de saída}")
mkdir -p "$saida"

carga="$HOME/liderancas/carga.tsv"
registro="gude-d2-fisica-$$"
fechar() {
  flock -x "$carga.lock" sed -i "/^gude-gude[[:space:]]$registro[[:space:]]/d" "$carga"
}
trap fechar EXIT
flock -x "$carga.lock" bash -c 'printf "%s\n" "$2" >> "$1"' carga "$carga" \
  "$(printf 'gude-gude\t%s\t%s\tD2: conferidor de física, Node 21\t20\t%s' "$registro" "$(date --iso-8601=seconds)" "$$")"

for revisao in 0741412 20ef72f 7d258f1; do
  mkdir "$saida/$revisao"
  git -C "$raiz" archive "$revisao" | tar -x -C "$saida/$revisao"
done

conferir=(taskset -c 21 node "$raiz/bancada/conferir.mjs")
"${conferir[@]}" gravar-queda "$saida/0741412" "$saida/referencia-queda.json"
"${conferir[@]}" gravar "$saida/0741412" "$saida/referencia-normal.json" --v2

for revisao in 20ef72f 7d258f1; do
  for tipo in queda normal; do
    printf '\n%s · %s\n' "$revisao" "$tipo"
    "${conferir[@]}" comparar "$saida/$revisao" "$saida/referencia-$tipo.json"
  done
done
