#!/usr/bin/bash
set -eu
t=$1
for nome in recorte canhao pouso quedas; do
  sha=$(git -C "$t/$nome" rev-parse HEAD)
  test "$(git rev-parse "$sha^")" = "$(git rev-parse b340a53)"
  git show --stat --oneline "$sha" >&2
  for h in 4:c80317e 7:59a36b3 8:4dd5ddb 9:e156035 11:e4d8a22 13:bb34b60 14:205daab 16:26be235 17:97eb88f 18:25e8a3e 19:a630813 20:e04671c 21:5117a08 22:c9f678e; do
    rc=0
    m=$(git merge-tree --write-tree "$sha" "${h#*:}") || rc=$?
    printf '%s\t%s\t%s\t%s\t%s\n' "$nome" "$sha" "$h" "$rc" "$m"
  done
done
