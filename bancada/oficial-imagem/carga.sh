#!/usr/bin/bash
set -eu
nome=${1:?Informe o nome do bloco}
shift
fila="$HOME/liderancas/carga.tsv"
chave="gude-f51-$nome-$$"
(
  flock -x 9
  if ! awk 'NR == 1 { exit ($1 > 60) }' /proc/loadavg; then
    printf '%s\n' 'Load1 acima de 60. Série aguardando uma nova janela.' >&2
    exit 61
  fi
  if rg -q $'^gude\tgude-f51-' "$fila"; then
    printf '%s\n' 'Já há uma série da F51 em execução.' >&2
    exit 62
  fi
  if [[ $nome = rtx ]] && rg -q gude-f47 "$fila"; then
    exit 47
  fi
  printf 'gude\t%s\t%s\tF51 %s\t%s\n' "$chave" "$(date -Is)" "$nome" "$$" >> "$fila"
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
