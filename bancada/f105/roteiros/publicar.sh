#!/usr/bin/bash
# Publicar explicitamente as etapas já conferidas. Só o fork, em fast-forward.
set -euo pipefail
t=$1
nome=$2
shift 2
cd "$(dirname "$0")/.."
[[ $(git branch --show-current) = aud/f105 ]]
git remote get-url --push origin | grep -qE '[:/]raiomarco/gude-gude-editor(.git)?$'
[[ "$nome" =~ ^(corridas|memoria|perfil)$ ]]
mkdir -p "$nome"
for f in "$@"; do
  [[ $f != */* && -f $t/evidencias/$f ]]
  if grep -Eqi '(authorization:|github_pat_|gh[pousr]_[[:alnum:]]{20}|bearer |password=|#[0-9])' "$t/evidencias/$f"; then echo "Revisar $f" >&2; exit 1; fi
  cp "$t/evidencias/$f" "$nome/"
  git add -f -- "$nome/$f"
done
git diff --cached --quiet || git commit -m "F105 · $nome · $1"
git push origin HEAD:refs/heads/aud/f105
test "$(git ls-remote origin refs/heads/aud/f105 | cut -f1)" = "$(git rev-parse HEAD)"
