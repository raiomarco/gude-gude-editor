#!/usr/bin/bash
set -euo pipefail
t=$1
cd "$t/aud"
heads=(4:50ccefe 7:59a36b3 8:4dd5ddb 9:e156035 11:e4d8a22 13:bb34b60 14:205daab 16:26be235 17:97eb88f 18:25e8a3e 19:a630813)
for id in zoom hover lados codificar; do
  h=$(git -C "$t/$id" rev-parse HEAD)
  base=b340a53
  if [[ $id = codificar ]]; then base=50ccefe; fi
  test "$(git rev-parse "$h^")" = "$(git rev-parse "$base")"
  git diff --check "$base" "$h"
  git show -1 --stat --format='%H %P %s' "$h" >&2
  for par in "${heads[@]}"; do
    outro=${par#*:}
    rc=0
    resultado=$(git merge-tree --write-tree --name-only --no-messages "$h" "$outro") || rc=$?
    if (( rc > 1 )); then exit "$rc"; fi
    printf '%s\t%s\t%s\t%s\t%s\n' "$id" "$h" "$par" "$rc" "${resultado//$'\n'/ }"
  done
done
