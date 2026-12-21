#!/bin/bash
set -euo pipefail
raiz=${1:?informe o diretório absoluto dos produtos}
mkdir -p "$raiz"
bash bancada/f140/mescla.sh >"$raiz/todos" 2>"$raiz/mescla"
for par in base:d0b95eca a1:v297/codificar-rapido~2 a2:v297/codificar-rapido~1 a:v297/codificar-rapido reuso:origin/pr/reuso-editor b:v297/codigo-guardado todos-prod:$(cat "$raiz/todos"); do
  mkdir "$raiz/${par%:*}"
  git archive "${par#*:}" | tar -xC "$raiz/${par%:*}"
done
npm install --prefix "$raiz" --no-audit --no-fund playwright-core@1.66.1
