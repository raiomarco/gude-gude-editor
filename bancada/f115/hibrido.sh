#!/usr/bin/bash
# Objetos locais sem criar branch, worktree ou alterar o índice da sessão.
set -euo pipefail
export GIT_INDEX_FILE="${1:?diretório temporário}/indice-$2"
trap 'rm -f "$GIT_INDEX_FILE"' EXIT
export GIT_AUTHOR_NAME='Bancada GUDE' GIT_AUTHOR_EMAIL='bancada@localhost'
export GIT_COMMITTER_NAME="$GIT_AUTHOR_NAME" GIT_COMMITTER_EMAIL="$GIT_AUTHOR_EMAIL"
export GIT_AUTHOR_DATE='2026-12-17T22:00:00-03:00' GIT_COMMITTER_DATE='2026-12-17T22:00:00-03:00'
git read-tree cea94e1
case "$2" in
  desenho) git restore --source=d0b95ec --staged -- desenho.js ;;
  externo) git restore --source=d0b95ec --staged -- externo.js ;;
  *) exit 2 ;;
esac
git commit-tree "$(git write-tree)" -p cea94e1 -m "F115 ensaio local com $2 da v2.97"
