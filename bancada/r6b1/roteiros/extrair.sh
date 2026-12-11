#!/usr/bin/bash
set -euo pipefail
raiz=$1
case "$raiz" in
  /tmp/gude-r6b1-*) ;;
  *) printf 'Informe uma pasta nova em /tmp/gude-r6b1-*\n' >&2; exit 2 ;;
esac
mkdir "$raiz"
R=$(cd "$(dirname "$0")" && pwd)
mkdir -p "$raiz"/{bancada295,base,grade-fina,preparar-pista,codificar,ima-editor,combinada,f85}
git archive 6b8e269 bancada | tar -xf - -C "$raiz/bancada295"
git archive b340a53 | tar -xf - -C "$raiz/base"
for nome in grade-fina preparar-pista codificar ima-editor; do
  git archive "v295/$nome" | tar -xf - -C "$raiz/$nome"
done
combinada=$(git merge-tree --write-tree v295/grade-fina v295/preparar-pista)
git archive "$combinada" | tar -xf - -C "$raiz/combinada"
git archive origin/aud/f85-seis-cortes bancada/f85-seis-cortes/roteiros | tar -xf - -C "$raiz/f85"
bash "$raiz/f85/bancada/f85-seis-cortes/roteiros/preparar.sh" "$raiz/f85"
python3 -I "$R/preparar-imagem.py" "$raiz"
python3 -I "$R/preparar-ganho.py" "$raiz"
