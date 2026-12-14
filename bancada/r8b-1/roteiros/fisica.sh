set -eu
cd "$1"
for n in 8 9 89 11 22 todos; do
  echo "$(date -Is) $n"
  pids=()
  for f in ref/bancada/referencia-d0b95ec*.json ref/bancada/desvio-d0b95ec.json; do
    node --no-warnings ref/bancada/conferir.mjs comparar "$PWD/$n" "$f" > "e/$n-${f##*/}.log" 2>&1 &
    pids+=($!)
  done
  node --no-warnings r/checkpoint.mjs "$PWD" "$n" > "e/$n-checkpoint.jsonl" &
  pids+=($!)
  rc=0
  for pid in "${pids[@]}"; do wait "$pid" || rc=1; done
  (( !rc )) || exit 1
done
