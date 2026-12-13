#!/usr/bin/bash
# Opcional. Publica somente no worktree de auditoria, em fast-forward no fork.
set -euo pipefail
t=$1
shift
a=$t/a/bancada/f103
cd "$a"
git remote get-url --push origin | grep -qE '[:/]raiomarco/gude-gude-editor(.git)?$'
mkdir -p evidencias
for nome in etapas.tsv "$@"; do
  cp "$t/evidencias/$nome" evidencias/
  git add -f -- "evidencias/$nome"
done
git diff --cached --quiet || git commit -m "F103 · $1"
sha=$(git rev-parse HEAD)
git push origin "$sha:refs/heads/aud/f103"
lido=$(git ls-remote origin refs/heads/aud/f103)
test "${lido%%[[:space:]]*}" = "$sha"
