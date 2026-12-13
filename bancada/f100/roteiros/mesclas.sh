#!/usr/bin/bash
set -euo pipefail
git for-each-ref --format='%(refname:short) %(objectname)' refs/remotes/origin/v295 | while read -r alvo sha; do
  if [[ $alvo = origin/v295/diagnostico-testar-2 ]]; then continue; fi
  rc=0
  saida=$(git merge-tree --write-tree --name-only v295/diagnostico-testar-2 "$sha") || rc=$?
  [[ $rc -le 1 ]]
  printf '%s\t%s\t%s\t%s\n' "$alvo" "$sha" "$rc" "$(echo "$saida" | sed -n '2,/^$/p' | xargs)" | sed 's/\t$//'
done
