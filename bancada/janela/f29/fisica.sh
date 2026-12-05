#!/usr/bin/bash
set -euo pipefail

roteiro=$(cd "$(dirname "$0")" && pwd)
repo=$(git -C "$roteiro" rev-parse --show-toplevel)
saida=$(realpath -m "$1")
shift
mkdir -p "$saida/conferidor"
git -C "$repo" archive bancada-2.7 bancada | tar -x -C "$saida/conferidor"

carga="$HOME/liderancas/carga.tsv"
registro="gude-f29-fisica-$$"
fechar() {
  flock -x "$carga.lock" sed -i "/^gude-gude[[:space:]]$registro[[:space:]]/d" "$carga"
}
trap fechar EXIT
trap 'exit 143' TERM
trap 'exit 130' INT
flock -x "$carga.lock" bash -c 'printf "%s\n" "$2" >> "$1"' carga "$carga" \
  "$(printf 'gude-gude\t%s\t%s\tF29: conferidor de física, Node 2\t15\t%s' "$registro" "$(date --iso-8601=seconds)" "$$")"

read -r -a conjuntos <<< "${F29_CONJUNTOS:-normal extra estresse queda}"
for revisao in "$@"; do
  git -C "$repo" rev-parse --verify "$revisao^{commit}" >/dev/null
  mkdir -p "$saida/$revisao"
  git -C "$repo" archive "$revisao" | tar -x -C "$saida/$revisao"
  for conjunto in "${conjuntos[@]}"; do
    sufixo="-${conjunto}"
    [[ "$conjunto" == normal ]] && sufixo=""
    printf '\n%s %s\n' "$revisao" "$conjunto"
    taskset -c 2 node "$saida/conferidor/bancada/conferir.mjs" comparar "$saida/$revisao" \
      "$saida/conferidor/bancada/referencia-d2f2987${sufixo}.json"
  done
done
