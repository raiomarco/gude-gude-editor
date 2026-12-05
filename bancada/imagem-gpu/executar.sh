#!/usr/bin/bash
set -euo pipefail
aqui=$(cd "$(dirname "$0")" && pwd)
: "${F44_TEMP:?Informe a pasta de trabalho para os dados da F44}"
mkdir -p "$F44_TEMP"/apoio
F44_TEMP=$(realpath "$F44_TEMP")
export F44_TEMP
frente=${F44_FRENTE:-f44}
export F44_SCOPE="gude-$frente-chromium-$$"
fila=~/liderancas/carga.tsv
(
  flock -x 9
  printf 'gude\t%s\t%s\t%s Chromium 4–11, Node 2, PID %s\n' "$F44_SCOPE" "$(date -u -Is)" "${frente^^}" "$$" >> "$fila"
) 9>"$fila.lock"
limpar() {
  (
    flock -x 9
    awk -F '\t' -v chave="$F44_SCOPE" '$2 != chave' "$fila" > "$fila.$F44_SCOPE"
    mv "$fila.$F44_SCOPE" "$fila"
  ) 9>"$fila.lock"
}
trap limpar EXIT
trap 'exit 130' INT
trap 'exit 143' TERM

git show 4a8b7bd:bancada/pc-fraco/chromium.sh |
  sed 's/gude-f34-/\${F44_SCOPE}-/' > "$F44_TEMP/chromium.sh"
chmod +x "$F44_TEMP/chromium.sh"
git archive 96ccda2 bancada/queda bancada/pistas-teste bancada/pistas-estresse/tudo-caro.json |
  tar -x -C "$F44_TEMP/apoio" --strip-components=1

TMPDIR="$F44_TEMP" taskset -c "${F44_CPUS:-4-11}" xvfb-run -a -s '-screen 0 2800x1800x24 -nolisten tcp' \
  taskset -c 2 node "$aqui/medir.mjs" "$@"
