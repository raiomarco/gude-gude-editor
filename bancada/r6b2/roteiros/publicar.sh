#!/usr/bin/bash
set -euo pipefail
repo=$1
mensagem=$2
shift 2
cd "$repo"
git add -- "$@"
git diff --cached --check
if git diff --cached --quiet; then exit 0; fi
git commit -m "$mensagem"
git push origin HEAD:refs/heads/aud/r6b2
lido=$(git ls-remote --exit-code --heads origin refs/heads/aud/r6b2)
printf '%s\n' "$lido"
test "${lido%%$'\t'*}" = "$(git rev-parse HEAD)"
