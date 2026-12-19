#!/usr/bin/env bash
# uso: rodar.sh <o-que> <descricao> <comando...>  — registra a carga em carga.tsv e remove no EXIT
set -u
oque="$1"; desc="$2"; shift 2
tsv="$HOME/liderancas/carga.tsv"; lock="$HOME/liderancas/carga.tsv.lock"
id="gude-a23-${oque}-$$"
(
  flock -x 9
  printf 'gude\t%s\t%s\t%s\t%s\n' "$id" "$(date -Is)" "$desc" "$$" >> "$tsv"
) 9>"$lock"
remover() {
  (
    flock -x 9
    sed -i "/${id}/d" "$tsv"
  ) 9>"$lock"
}
trap remover EXIT
"$@"
