#!/usr/bin/bash
set -euo pipefail
p=/tmp/gude-f93-provas
pages=$1
produto=$2
site=https://raiomarco.github.io/gude-gude-editor
mkdir -p "$p/http"
shift 2
for nome in "$@"; do
  arquivo="${nome//\//_}"
  curl --fail --silent --show-error --location --max-time 20 \
    -H 'Cache-Control: no-cache' "$site/$nome?f93=$pages" -o "$p/http/$arquivo"
  git show "$pages:$nome" > "$p/http/$arquivo.git"
  cmp -s "$p/http/$arquivo" "$p/http/$arquivo.git"
  printf '%s\t%s\t%s\n' "$nome" "$(sha256sum "$p/http/$arquivo" | cut -d' ' -f1)" "$pages"
done
printf -v marca '`otimizado/` usa `%.7s`' "$produto"
rg -qF "$marca" "$p/http/README.md"
