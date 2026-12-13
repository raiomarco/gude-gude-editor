#!/usr/bin/bash
set -euo pipefail
etapa=$1
shift
carga=~/liderancas/carga.tsv
id=gude-f106-$etapa-$$
exec 9>"$carga.lock"
livre() {
  flock -x 9
  read -r um resto < /proc/loadavg
  local ocupada=0
  if grep -q $'^gude\t' "$carga"; then ocupada=1; fi
  # Em janela leve, dê ao trio que aguarda a primeira chance de reserva.
  if [[ $etapa != memoria-* && $SECONDS -lt 120 ]] && awk -v l="$um" 'BEGIN {exit !(l<15)}' &&
      systemctl --user is-active --quiet gude-f106-controle.service; then return 1; fi
  if [[ $etapa = memoria-* ]]; then
    printf '%s\t%s\t%s\t%d\n' "$(date -Is)" "$etapa" "$um" "$ocupada" >> "$F106_EVIDENCIAS/janelas.tsv"
    if (( $(date +%s) >= F106_LIMITE )); then exit 75; fi
    if ! awk -v l="$um" 'BEGIN {exit !(l < 10)}'; then return 1; fi
  fi
  (( ! ocupada )) && awk -v l="$um" 'BEGIN {exit (l > 60)}'
}
until livre; do
  flock -u 9
  timeout 6 sleep 5
done
limpar() {
  flock -x 9
  sed -i "/^gude[[:space:]]${id}[[:space:]]/d" "$carga"
}
trap limpar EXIT
trap 'exit 143' TERM
trap 'exit 130' INT
printf 'gude\t%s\t%s\t%s\t%s\n' "$id" "$(date -Is)" "F106 $etapa" "$$" >> "$carga"
flock -u 9
echo "$um $resto" >&2
"$@" 9>&-
