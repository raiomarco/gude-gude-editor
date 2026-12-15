set -eu
cd "$1"
for id in 17 trio;do
  while ! awk '{exit ($1>60)}' /proc/loadavg; do sleep 10; done
  node r/transporte.mjs "$1" "$id" > "e/transporte-$id.jsonl"
  while ! awk '{exit ($1>60)}' /proc/loadavg; do sleep 10; done
  node r/transporte.mjs "$1" "$id" queda > "e/queda-$id.jsonl"
done
