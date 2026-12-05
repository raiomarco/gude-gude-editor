#!/usr/bin/bash
set -euo pipefail

roteiro=$(cd "$(dirname "$0")" && pwd)
export F29_REPO
F29_REPO=$(git -C "$roteiro" rev-parse --show-toplevel)
saida=$(realpath -m "$1")
shift
mkdir -p "$saida"
git -C "$F29_REPO" archive d9f9e10 bancada | tar -x -C "$saida"
python3 "$roteiro/preparar.py" "$saida"

carga="$HOME/liderancas/carga.tsv"
registro="gude-f29-$$"
fechar() {
  flock -x "$carga.lock" sed -i "/^gude-gude[[:space:]]$registro[[:space:]]/d" "$carga"
}
trap fechar EXIT
trap 'exit 143' TERM
trap 'exit 130' INT
flock -x "$carga.lock" bash -c 'printf "%s\n" "$2" >> "$1"' carga "$carga" \
  "$(printf 'gude-gude\t%s\t%s\tF29: Chromium 4–11, Node 2, GPU compartilhada\t20\t%s' "$registro" "$(date --iso-8601=seconds)" "$$")"

xvfb-run -a -s '-screen 0 2800x1800x24 -nolisten tcp' taskset -c 2 node "$saida/bancada/janela/a7/medir.mjs" \
  --saida "$saida" --filtro '^[^/]+/(200|1000)/3d/[12]/(toda|perto|arrasto)/(normal|queda)$' "$@"
