#!/usr/bin/bash
set -euo pipefail

aqui=$(cd "$(dirname "$0")" && pwd)
f51="$aqui/../oficial-imagem"
pasta=$(realpath "${2:?Informe a pasta temporária}")
if [[ ${1:?Informe preparar ou medir} = preparar ]]; then
  "$f51/executar.sh" preparar "$pasta"
  mkdir -p "$pasta/antes"
  git archive 96ccda2 | tar -x -C "$pasta/antes"
  patch -s "$pasta/janela.mjs" "$aqui/janela.patch"
  node --check "$pasta/janela.mjs"
  exit
fi
[[ $1 = medir ]]
bloco=${3:?Informe o nome da série}
plano=${4:-"$aqui/plano.json"}
fila="$HOME/liderancas/carga.tsv"
chave="gude-f53-$bloco-$$"

(
  flock -x 9
  if rg -q '(^|[[:space:]])gude-f52' "$fila"; then
    printf 'A F52 ainda tem uma linha na fila.\n' >&2
    exit 52
  fi
  python3 -I "$aqui/carga.py" autorizar "$pasta/carga-espera.tsv" > "$pasta/inicio-$bloco.tsv"
  while IFS=$'\t' read -r chave_ativa pid_ativo; do
    if kill -0 "$pid_ativo" 2>/dev/null; then
      printf 'Série GUDE ativa: %s (%s)\n' "$chave_ativa" "$pid_ativo" >&2
      exit 62
    fi
  done < <(awk -F '\t' '$1 == "gude" && $5 ~ /^[1-9][0-9]*$/ { print $2 "\t" $5 }' "$fila")
  printf 'gude\t%s\t%s\tF53 %s, Chromium 4–11, Node 2\t%s\n' "$chave" "$(date -Is)" "$bloco" "$$" >> "$fila"
) 9>"$fila.lock"

limpar() {
  (
    flock -x 9
    awk -F '\t' -v chave="$chave" '$2 != chave' "$fila" > "$fila.$chave"
    mv "$fila.$chave" "$fila"
  ) 9>"$fila.lock"
}
trap limpar EXIT
trap 'exit 130' INT
trap 'exit 143' TERM

export F34_TEMP="$pasta" TMPDIR="$pasta" F34_WRAPPER="$f51/chromium.sh"
export F53_SCOPE="$chave-chromium"

taskset -c 4-11 xvfb-run -a -n 269 -s '-screen 0 2800x1800x24 -nolisten tcp' \
  taskset -c 2 node "$pasta/janela.mjs" surge "$plano"
