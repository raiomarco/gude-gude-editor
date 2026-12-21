#!/usr/bin/bash
set -euo pipefail
etapa=$1
shift
carga=~/liderancas/carga.tsv
id=gude-f123-$etapa-$$
exec 9>"$carga.lock"
# Só uma F123 por vez. Aceita a segunda unidade GUDE apenas se o
# outro processo estiver nas CPUs 20–25 da F125 e nós nas 8–15.
vaga() {
  local outra pid
  outra=$(awk -F '\t' '$1=="gude" {print $2, $5}' "$carga")
  [[ -z $outra ]] && return 0
  [[ $outra =~ ^gude-f125-[a-z0-9-]+[[:blank:]]([0-9]+)$ ]] || return 1
  pid=${BASH_REMATCH[1]}
  grep -Eq '^Cpus_allowed_list:[[:blank:]]+20-25$' "/proc/$pid/status"
}
while true; do
  uptime >&2
  flock -x 9
  if awk 'NR == 1 { exit ($1 > 60) }' /proc/loadavg &&
     vaga; then
    cat /proc/loadavg >&2
    break
  fi
  flock -u 9
  timeout 30 sleep 30 || true
done
limpar() {
  flock -x 9
  sed -i "/^gude[[:space:]]${id}[[:space:]]/d" "$carga"
}
trap limpar EXIT
trap 'exit 143' TERM
trap 'exit 130' INT
printf 'gude\t%s\t%s\t%s\t%s\n' "$id" "$(date -Is)" "F123 $etapa" "$$" >> "$carga"
flock -u 9
"$@" 9>&-
