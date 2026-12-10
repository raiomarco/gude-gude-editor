#!/usr/bin/bash
set -euo pipefail
d=${1:?Pasta em /tmp/gude-f92}
modo=${2:?prova, limiar ou ganho}
r=$(cd "$(dirname "$0")" && pwd)
taskset -c 20 node "$r/avisos.mjs" "$modo" "$d" > "$d/f92/evidencias/node-$modo.jsonl"
