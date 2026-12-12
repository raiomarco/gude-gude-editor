#!/usr/bin/bash
set -euo pipefail
t=$1
[[ $t =~ ^/tmp/gude-r6c3-[a-zA-Z0-9-]+$ ]]
mkdir -m 700 "$t"
r=$(realpath bancada/r6c2/roteiros)
sed -e 's/gude-r6c-/gude-r6c3-/g' -e "s@^roteiros=.*@roteiros=$(realpath bancada/r6c/roteiros)@" \
  bancada/r6c/roteiros/preparar-provas.sh > "$t/preparo.sh"
bash "$t/preparo.sh" "$t" 5299be8
sed -i 's/gude-r6c-/gude-r6c3-/g' "$t/navegador.sh"
for f in carga.sh sonda-gpu.sh; do
  sed 's/gude-r6c2-/gude-r6c3-/g;s/R6c-2/R6c-3/g' "$r/$f" > "$t/$f"
done
python3 -I "$r/adaptar-r6c2.py" "$t"
cp "$r"/{desvios.mjs,carga-leve.py} "$t/"
# Reaproveita a extração da referência e a busca de abertura, sem a bisseção.
sed -e 's/gude-r6c2-/gude-r6c3-/g' -e '/^variantes = /,/^medir = /{ /^medir = /!d; }' \
  "$r/preparar-desvios.py" > "$t/referencia.py"
python3 -I "$t/referencia.py" "$t"
