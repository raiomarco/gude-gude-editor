#!/usr/bin/bash
set -euo pipefail
cd /tmp/gude-f91-provas
node --input-type=module -e 'import fs from "node:fs"; const a=JSON.parse(fs.readFileSync("pistas.json")); console.log(["fallback",...a.filter(x=>!x.erros).map(x=>x.id)].join("\n"));' |
  xargs -P 4 -n 1 --process-slot-var=F91_CPU bash -c '
    taskset -c "$((16 + F91_CPU))" node --expose-gc scripts/checkpoints.mjs "$1" > "logs/checkpoints-$1.jsonl" 2> "logs/checkpoints-$1.err"
  ' checkpoints
cat logs/checkpoints-*.jsonl > logs/checkpoints.jsonl
