#!/usr/bin/bash
set -euo pipefail
titulo=$1
shift
git diff --check
git add -- "$@"
git diff --cached --check
git commit -m "$titulo"
git push origin aud/f96
sha=$(git rev-parse HEAD)
remoto=$(git ls-remote origin refs/heads/aud/f96 | cut -f1)
test "$sha" = "$remoto"
printf '%s\t%s\n' "aud/f96" "$remoto"
