#!/usr/bin/bash
set -euo pipefail
nome=${1:?}
shift
fila="$HOME/liderancas/carga.tsv"
chave="gude-f65c-$nome-$$"
(
  flock -x 9
  awk 'NR == 1 { exit ($1 > 60) }' /proc/loadavg
  while IFS=$'\t' read -r projeto registro data descricao pid; do
    if [[ $projeto = gude && $pid =~ ^[0-9]+$ ]] && kill -0 "$pid" 2>/dev/null; then
      printf 'Carga GUDE ativa: %s\n' "$registro" >&2
      exit 62
    fi
  done < "$fila"
  printf 'gude\t%s\t%s\tF65c %s\t%s\n' "$chave" "$(date -Is)" "$nome" "$$" >> "$fila"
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
"$@"
