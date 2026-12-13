#!/usr/bin/bash
set -euo pipefail
for etapa in "$@"; do
  for arquivo in dados/"$etapa"-*.jsonl; do
    registro=${arquivo%.jsonl}.err
    grep -qs 'Finished with result: success' "$registro" || exit 1
    gzip -cn "$arquivo" > "$arquivo.gz"
    git add "$arquivo.gz" "$registro"
  done
done
