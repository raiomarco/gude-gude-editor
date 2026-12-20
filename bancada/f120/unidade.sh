#!/usr/bin/bash
set -euo pipefail
t=/tmp/gude-f120-dados
a=$(cd "$(dirname "$0")" && pwd)
cd "$a/../.."
etapa=$1
shift
cpus=16-23
if [[ $etapa = bordas || $etapa = direita || $etapa = clique ]]; then cpus=24-27; fi
if [[ ${F120_UNIDADE:-} != sim ]]; then
  mkdir -p "$t"
  while ! awk '{exit ($1>60)}' /proc/loadavg; do sleep 20; done
  systemd-run --user --unit="gude-f120-$etapa" --collect --working-directory="$PWD" \
    -p AllowedCPUs="$cpus" -p RuntimeMaxSec=5h -p StandardOutput="append:$t/$etapa.log" -p StandardError=inherit \
    --setenv=F120_UNIDADE=sim /usr/bin/bash "$a/unidade.sh" "$etapa" "$@"
  exit
fi
carga=$HOME/liderancas/carga.tsv
id=gude-f120-$etapa-$$
exec 9>"$carga.lock"
while true; do
  flock -x 9
  if awk '{exit ($1>60)}' /proc/loadavg && awk -F '\t' -v etapa="$etapa" '$1=="gude" && $2 !~ /^gude-f116-ganho-/ && !(etapa~/^(bordas|direita|clique)$/ && $2 ~ /^gude-f120-imagem-/) && !(etapa=="imagem-direita" && $2 ~ /^gude-f120-clique-/) {ocupada=1} END {exit ocupada}' "$carga"; then break; fi
  flock -u 9
  sleep 20
done
limpar() {
  flock -x 9
  sed -i "/^gude[[:space:]]${id}[[:space:]]/d" "$carga"
}
trap limpar EXIT
trap 'exit 143' TERM
trap 'exit 130' INT
printf 'gude\t%s\t%s\t%s\t%s\n' "$id" "$(date -Is)" "F120 $etapa" "$$" >> "$carga"
flock -u 9
date -Is
cat /proc/loadavg
bash "$a/$etapa.sh" "$t" "$a" "$@" 9>&-
echo "OK $(date -Is)"
