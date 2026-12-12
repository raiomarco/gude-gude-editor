#!/usr/bin/bash
set -euo pipefail
t=$1
candidata=${2:-5299be8}
case $t in /tmp/gude-r6c2-*) ;; *) exit 64 ;; esac
r=$(cd "$(dirname "$0")" && pwd)
# O preparo da R6c valida o prefixo do destino. A R6c-2 tem seu próprio prefixo.
mkdir "$t"
sed 's@/tmp/gude-r6c-\*)@/tmp/gude-r6c2-*)@' "$r/../../r6c/roteiros/preparar-provas.sh" > "$t/preparar-r6c2-fonte.sh"
# Mantém a resolução dos roteiros de origem no preparador.
sed -i "s@^roteiros=.*@roteiros=\"$(realpath "$r/../../r6c/roteiros")\"@" "$t/preparar-r6c2-fonte.sh"
bash "$t/preparar-r6c2-fonte.sh" "$t" "$candidata"
sed -i 's/gude-r6c-/gude-r6c2-/g' "$t/navegador.sh"
cp "$r"/{adaptar-r6c2.py,carga.sh,carga-leve.py,rodada.sh,sonda-gpu.sh,variantes.py} "$t/"
cp "$r/../evidencias/historico.json" "$t/dados/"
python3 "$t/adaptar-r6c2.py" "$t"
python3 "$t/variantes.py" b340a53 "$candidata" "$t/variantes.index" > "$t/dados/variantes.tsv"
node --check "$t/oficial/3d/medir.mjs"
node --check "$t/oficial/3d/pagina.mjs"
