#!/usr/bin/bash
set -euo pipefail
repo=$1
mensagem=$2
shift 2
cd "$repo"
exec 8>"$(git rev-parse --path-format=absolute --git-path r6b3-publicacao.lock)"
flock -x 8
git add -- "$@"
git diff --cached --check
if git diff --cached --quiet; then exit 0; fi
git commit -m "$mensagem"
git push origin HEAD:refs/heads/aud/r6b3
lido=$(git ls-remote --exit-code --heads origin refs/heads/aud/r6b3)
printf '%s\n' "$lido"
test "${lido%%$'\t'*}" = "$(git rev-parse HEAD)"
