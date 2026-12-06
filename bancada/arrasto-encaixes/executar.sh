#!/usr/bin/bash
set -euo pipefail
: "${F42_TEMP:?Informe um diretório temporário próprio e vazio}"
: "${F56_ROTEIRO:=f49}"
fila="$HOME/liderancas/carga.tsv"
chave="gude-f56-${1:?Informe o modo}-$$"
export F42_SCOPE="$chave-chromium" TMPDIR="$F42_TEMP"
export F42_GESTOS=peca F42_N=200
mkdir -p "$TMPDIR"
(
  flock -x 9
  read -r carga _ < /proc/loadavg
  if ! awk -v n="$carga" 'BEGIN { exit (n > 60) }'; then
    printf 'Carga acima de 60: %s\n' "$carga" >&2
    exit 1
  fi
  while read -r pid; do
    if kill -0 "$pid" 2>/dev/null; then
      printf 'Outra unidade pesada do GUDE está ativa: PID %s\n' "$pid" >&2
      exit 1
    fi
  done < <(awk -F '\t' '$1 == "gude" && $5 ~ /^[0-9]+$/ { print $5 }' "$fila")
  printf 'gude\t%s\t%s\tF56 Chromium 20–27 em software, Node 28, 4 GiB\t%s\n' "$chave" "$(date -Is)" "$$" >> "$fila"
) 9>"$fila.lock"
limpar() {
  if systemctl --user --quiet is-active "$F42_SCOPE.scope"; then
    systemctl --user stop "$F42_SCOPE.scope"
  fi
  (
    flock -x 9
    awk -F '\t' -v chave="$chave" '$2 != chave' "$fila" > "$fila.$chave"
    mv "$fila.$chave" "$fila"
  ) 9>"$fila.lock"
}
trap limpar EXIT
trap 'exit 130' INT
trap 'exit 143' TERM

if [[ $1 == matriz ]]; then
  shift
  export F42_CASOS="${F42_CASOS:-longe,mista,recorte,choque,campo,largura,sobreposicao}"
  for F49_DPR in 1 2; do
    for F49_CUSTO in 2 9; do
      export F49_DPR F49_CUSTO
      taskset -c 28 xvfb-run -a -s '-screen 0 2800x1800x24 -nolisten tcp' \
        node "$F42_TEMP/f50/medir.mjs" prova "$@"
    done
  done
else
  taskset -c 28 xvfb-run -a -s '-screen 0 2800x1800x24 -nolisten tcp' \
    node "$F42_TEMP/$F56_ROTEIRO/medir.mjs" "$@"
fi
