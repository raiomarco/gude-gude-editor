#!/usr/bin/env bash
set -euo pipefail
cd "$1"
raiz=/tmp/gude-r6a-trabalho
roteiros=$(cd -- "$(dirname -- "$0")" && pwd)
export R6A_CANVAS="$raiz/node_modules/@napi-rs/canvas/index.js"
carga=~/liderancas/carga.tsv
id=gude-r6a-medicoes-$$
exec 9>"$carga.lock"
for tentativa in {1..240}; do
  flock -x 9
  read -r carga_atual _ < /proc/loadavg
  if awk -v carga_atual="$carga_atual" 'BEGIN { exit !(carga_atual <= 60) }' &&
     awk -F '\t' '$1=="gude" { ocupada=1 } END { exit ocupada }' "$carga"; then
    break
  fi
  flock -u 9
  sleep 5
done
if ! awk -v carga_atual="$carga_atual" 'BEGIN { exit !(carga_atual <= 60) }' ||
   ! awk -F '\t' '$1=="gude" { ocupada=1 } END { exit ocupada }' "$carga"; then exit 3; fi
limpar() {
  flock -x 9
  sed -i "/^gude[[:space:]]${id}[[:space:]]/d" "$carga"
}
trap limpar EXIT
trap 'exit 143' TERM
trap 'exit 130' INT
printf 'gude\t%s\t%s\t%s\t%s\n' "$id" "$(date --iso-8601=seconds)" "Microbenchmarks e complemento das referências v2.95" "$$" >> "$carga"
flock -u 9
exec > "$raiz/medicoes.log" 2>&1
falha=0
for perfil in checkpoint ciclo desenho avisos codificar portais passo worker; do
  printf '%s %s\n' "$(date --iso-8601=seconds)" "$perfil"
  if taskset -c 18,19 node --no-warnings "$roteiros/medir.mjs" "$PWD" "$raiz" "$perfil" > "$raiz/$perfil.jsonl" 2> "$raiz/$perfil.err"; then
    printf 'OK %s\n' "$perfil"
  else
    cat "$raiz/$perfil.err"
    falha=1
  fi
done
base=bancada/referencia-b340a53
for alvo in extra botao-e-porta; do
  if [ "$alvo" = extra ]; then
    casos=(portal-e-encontro/200/25/6 apocalipse/200/8/6 bumper-e-caixa/100/35/6 funil-com-pinos/200/90/6 canhoes-cruzados/200/60/6 cima3/200/180 cima4/200/180 cima4/30/15@final pecas-v25/200/90/6)
  else
    casos=(botao-e-porta/30/20/1)
  fi
  printf '%s Referências com o intervalo original %s\n' "$(date --iso-8601=seconds)" "$alvo"
  node --no-warnings bancada/conferir.mjs gravar-extra . "$raiz/$alvo.json" --v29 "${casos[@]}"
  node --no-warnings bancada/conferir.mjs comparar . "$raiz/$alvo.json"
  cmp "$raiz/$alvo.json" "$base-$alvo.json"
done
exit "$falha"
