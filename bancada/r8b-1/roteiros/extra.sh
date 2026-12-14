set -euo pipefail
t=$1
cd "$t"
node r/mundos.mjs "$t" "$t/ref/bancada" > e/mundos.jsonl &
pids=($!)
for id in 11 22 1122 todos;do
  node r/montagem.mjs "$t" "$id" > "e/montagem-$id.jsonl" &
  pids+=($!)
done
rc=0
for pid in "${pids[@]}"; do wait "$pid" || rc=1; done
exit "$rc"
