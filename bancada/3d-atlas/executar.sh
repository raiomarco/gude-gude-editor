#!/usr/bin/bash
set -euo pipefail
modo=${1:?Informe perfil, fita, janela, pixel, prova, abertura, malha ou fisica}
perfil=${2:?Informe b, c ou rtx}
export TMPDIR=${3:?Informe o diretório temporário existente}
shift 3
aqui=$(cd "$(dirname "$0")" && pwd)
fila="$HOME/liderancas/carga.tsv"
chave="${F73_PREFIXO:-gude-f73}-$modo-$perfil-$$"
export F73_SCOPE="$chave-chromium"
export F73_CHROMIUM=${F73_CHROMIUM:-"$HOME/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome"}
case "$perfil" in
  b|c) export F73_CPUS=20-27 ;;
  rtx) export F73_CPUS=4-11 ;;
  *) exit 2 ;;
esac
registrar() {
  flock -x 9
  if ! awk 'NR == 1 { exit ($1 > 60) }' /proc/loadavg; then
    echo 'Load1 acima de 60.' >&2
    exit 61
  fi
  while read -r pid; do
    if kill -0 "$pid" 2>/dev/null; then
      echo "Outra unidade GUDE está ativa ($pid)." >&2
      exit 62
    fi
  done < <(awk -F '\t' '$1 == "gude" && $5 ~ /^[0-9]+$/ { print $5 }' "$fila")
  printf 'gude\t%s\t%s\tF73 %s %s\t%s\n' "$chave" "$(date -Is)" "$modo" "$perfil" "$$" >> "$fila"
}
limpar() {
  flock -x 9
  awk -F '\t' -v chave="$chave" '$2 != chave' "$fila" > "$fila.$chave"
  mv "$fila.$chave" "$fila"
}
registrar 9>"$fila.lock"
trap 'limpar 9>"$fila.lock"' EXIT
trap 'exit 130' INT
trap 'exit 143' TERM
if [[ $modo == fisica ]]; then
  ref=${1:?Informe o commit presente neste checkout}
  arvore=${F73_ARVORE_FISICA:-$PWD}
  [[ $(git rev-parse "$ref") == "$(git -C "$arvore" rev-parse HEAD)" ]]
  for sufixo in '' -extra -estresse -queda; do
    taskset -c 28 node bancada/conferir.mjs comparar "$arvore" "bancada/referencia-d2f2987$sufixo.json"
  done
  exit
fi
if [[ $modo == fita || $modo == pixel ]]; then
  git show 9be1e45:bancada/oficial-imagem/fita.patch > "$TMPDIR/fita.patch"
  git show 9be1e45:bancada/desenho-deterministico/quadros.mjs > "$TMPDIR/quadros.mjs"
  patch -s "$TMPDIR/quadros.mjs" "$TMPDIR/fita.patch"
fi
taskset -c "$F73_CPUS" xvfb-run -a -s '-screen 0 2800x1800x24 -nolisten tcp' \
  taskset -c 28 node "$aqui/medir.mjs" "$modo" "$perfil" "$@"
