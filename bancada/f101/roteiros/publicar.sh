#!/usr/bin/bash
set -euo pipefail
t=$1
shift
a=$t/aud/bancada/f101
mkdir -p "$a/evidencias"
cp -R "$t/roteiros" "$a/"
cp "$t/README.md" "$a/"
for nome in etapas.tsv "$@"; do cp "$t/evidencias/$nome" "$a/evidencias/"; done
git -C "$t/aud" add -f -- bancada/f101
git -C "$t/aud" commit -m "F101 · $1"
git -C "$t/aud" push origin refs/heads/aud/f101:refs/heads/aud/f101
lido=$(git -C "$t/aud" ls-remote origin refs/heads/aud/f101)
echo "$lido"
test "${lido%%[[:space:]]*}" = "$(git -C "$t/aud" rev-parse HEAD)"
