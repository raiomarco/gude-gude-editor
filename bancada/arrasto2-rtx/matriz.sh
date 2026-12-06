#!/usr/bin/bash
set -euo pipefail
: "${F42_TEMP:?}"
ref=${1:?}
saida=${2:?}
fila="$HOME/liderancas/carga.tsv"
chave="gude-f63-matriz-$$"
export F42_SCOPE="$chave-chromium" TMPDIR="$F42_TEMP" F49_CPUS=4-11
export F42_BASE=0741412 F42_GESTOS=peca F42_N=200
export F42_CASOS=longe,mista,recorte,choque,campo,largura,sobreposicao
(
  flock -x 9
  awk 'NR==1 {exit !($1 < 60)}' /proc/loadavg
  while read -r pid; do
    if kill -0 "$pid" 2>/dev/null; then echo "GUDE ativo: $pid" >&2; exit 1; fi
  done < <(awk -F '\t' '$1=="gude" && $5 ~ /^[0-9]+$/ {print $5}' "$fila")
  printf 'gude\t%s\t%s\tF63 matriz RTX CPUs 4–11 Node 2\t%s\n' "$chave" "$(date -Is)" "$$" >> "$fila"
) 9>"$fila.lock"
limpar() {
  if systemctl --user --quiet is-active "$F42_SCOPE.scope"; then systemctl --user stop "$F42_SCOPE.scope"; fi
  ( flock -x 9; awk -F '\t' -v chave="$chave" '$2 != chave' "$fila" > "$fila.$chave"; mv "$fila.$chave" "$fila" ) 9>"$fila.lock"
}
trap limpar EXIT
trap 'exit 130' INT
trap 'exit 143' TERM
for F49_DPR in 1 2; do
  for F49_CUSTO in 2 9; do
    export F49_DPR F49_CUSTO
    taskset -c 2 xvfb-run -a -s '-screen 0 2800x1800x24 -nolisten tcp' node "$F42_TEMP/f50/medir.mjs" prova "$saida" "$ref"
  done
done
