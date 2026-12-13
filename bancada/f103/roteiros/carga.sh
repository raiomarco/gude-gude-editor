#!/usr/bin/bash
set -euo pipefail
etapa=$1
shift
carga=~/liderancas/carga.tsv
id=gude-f103-$etapa-$$
# Depois do Chromium, se há um par esperando e a máquina está perto
# do limite, dê até 90 s para a carga cair. Não reserve a vaga na espera.
if [[ $etapa != memoria-* && -s $F103_EVIDENCIAS/janelas.tsv ]]; then
  for ((i=0; i<18; i++)); do
    awk '$1 < 16 {ok=1} END {exit !ok}' /proc/loadavg || break
    ultima=$(tail -1 "$F103_EVIDENCIAS/janelas.tsv" | cut -f1)
    (( $(date +%s) - $(date -d "$ultima" +%s) < 12 )) || break
    timeout 6 sleep 5
  done
fi
exec 9>"$carga.lock"
livre() {
  flock -x 9
  read -r um resto < /proc/loadavg
  local ocupada=0
  if grep -q $'^gude\t' "$carga"; then ocupada=1; fi
  if [[ $etapa = memoria-* ]]; then
    printf '%s\t%s\t%s\t%d\n' "$(date -Is)" "$etapa" "$um" "$ocupada" >> "$F103_EVIDENCIAS/janelas.tsv"
    if (( $(date +%s) >= F103_LIMITE )); then exit 75; fi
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
printf 'gude\t%s\t%s\t%s\t%s\n' "$id" "$(date -Is)" "F103 $etapa" "$$" >> "$carga"
flock -u 9
echo "$um $resto" >&2
"$@" 9>&-
