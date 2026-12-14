set -euo pipefail
cd "$1"
for par in 8:782cf6a 9:4c1f82d 7:59a36b3; do
  n=${par%:*}
  rev=${par#*:}
  test "$(git -C "$n" rev-parse HEAD^)" = "$(git -C aud rev-parse d4de034)"
  test "$(git -C "$n" log -1 --format='%an %ae %aI %B')" = "$(git -C aud log -1 --format='%an %ae %aI %B' "$rev")"
  node --check "$n/fisica.js"
  node --check "$n/rapier2d-compat-0.14.0.es.js"
  echo "$n $(git -C "$n" rev-parse HEAD) $rev autoria, data, mensagem, base e sintaxe OK"
done
