set -euo pipefail
cd "$1"
rodar() {
  local n=$1 f=$2
  while ! awk '{exit ($1>60)}' /proc/loadavg; do sleep 10; done
  if [[ $f == checkpoint ]]; then
    local destino="e/$n-checkpoint.jsonl"
    if [[ -f $destino && $(wc -l <"$destino") == 6 ]]; then return; fi
    node --no-warnings r/checkpoint.mjs "$PWD" "$n" > "$destino"
  else
    local destino="e/$n-${f##*/}.log"
    if grep -qs '^OK: tudo idêntico' "$destino"; then return; fi
    node --no-warnings ref/bancada/conferir.mjs comparar "$PWD/$n" "$f" > "$destino" 2>&1
  fi
}
export -f rodar
for f in ref/bancada/referencia-d0b95ec-estresse.json checkpoint ref/bancada/referencia-d0b95ec*.json ref/bancada/desvio-d0b95ec.json;do
 for n in 8 9 89 11 22 todos; do echo "$n $f";done
done | awk '!visto[$0]++' | xargs -n2 -P7 bash -ec 'rodar "$@"' _
