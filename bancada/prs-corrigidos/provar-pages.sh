#!/usr/bin/bash
set -euo pipefail
: "${F45_TEMP:?Informe uma pasta de saída}"
ref=${1:?Informe o commit de Pages}
shift
if [[ $# == 0 ]]; then set -- a-1 a-2 b-1 b-2; fi
aqui=$(cd "$(dirname "$0")" && pwd)
mkdir -p "$F45_TEMP"
export F45_SCOPE="gude-f45-pages-$$"
git show 4a8b7bd:bancada/pc-fraco/chromium.sh | sed 's/gude-f34-/\${F45_SCOPE}-/' > "$F45_TEMP/chromium.sh"
chmod +x "$F45_TEMP/chromium.sh"
fila=~/liderancas/carga.tsv
(
  flock -x 9
  printf 'gude\t%s\t%s\tF45 Pages Chromium 4–11, Node 2, PID %s\n' "$F45_SCOPE" "$(date -u -Is)" "$$" >> "$fila"
) 9>"$fila.lock"
limpar() { flock -x "$fila.lock" sed -i "/^gude[[:space:]]$F45_SCOPE[[:space:]]/d" "$fila"; }
trap limpar EXIT
trap 'exit 130' INT
trap 'exit 143' TERM
TMPDIR="$F45_TEMP" taskset -c "${F45_CHROMIUM_CPUS:-4-11}" xvfb-run -a -s '-screen 0 2800x1800x24 -nolisten tcp' taskset -c 2 node "$aqui/pages-rgba.mjs" \
  "$(git rev-parse --verify "$ref^{commit}")" "$F45_TEMP/pages.jsonl" "$@"
