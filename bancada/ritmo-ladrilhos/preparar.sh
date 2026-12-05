#!/usr/bin/bash
set -eu
: "${F34_TEMP:?Defina um diretório temporário vazio para a F35}"
pasta=$(cd "$(dirname "$0")" && pwd)
mkdir -p "$F34_TEMP/bancada/pc-fraco"
for nome in rodar.mjs chromium.sh; do
  git show "4a8b7bd:bancada/pc-fraco/$nome" > "$F34_TEMP/bancada/pc-fraco/$nome"
done
sed -i 's/gude-f34-/gude-f35-/g' "$F34_TEMP"/bancada/pc-fraco/{rodar.mjs,chromium.sh}
chmod +x "$F34_TEMP/bancada/pc-fraco/chromium.sh"
ln -s "$pasta/../queda" "$F34_TEMP/bancada/queda"
ln -s "$pasta/../pistas-teste" "$F34_TEMP/bancada/pistas-teste"
cp "$F34_TEMP/bancada/pc-fraco/rodar.mjs" "$F34_TEMP/bancada/pc-fraco/ritmo.mjs"
python3 "$pasta/instrumentar-ritmo.py" "$F34_TEMP/bancada/pc-fraco/ritmo.mjs"

for versao in original aa otimizado; do
  ref=0741412
  if [[ $versao == otimizado ]]; then ref=96ccda2; fi
  mkdir -p "$F34_TEMP/versoes/$versao"
  git archive "$ref" | tar -x -C "$F34_TEMP/versoes/$versao"
done
for versao in original otimizado; do
  for variante in recorte descarte; do
    pasta_variante="$F34_TEMP/versoes/$versao-$variante"
    cp -a "$F34_TEMP/versoes/$versao" "$pasta_variante"
    patch -s -p1 -d "$pasta_variante" < "$pasta/$variante.patch"
  done
done
ln -s otimizado "$F34_TEMP/versoes/otimizado-aa"
cat > "$F34_TEMP/ritmo.json" <<'JSON'
[
  {"id":"otimizado","casos":["nativo/cima4/1000/3d"]},
  {"id":"aa","casos":["nativo/cima4/1000/3d"]}
]
JSON
cat > "$F34_TEMP/queda-otimizada.json" <<'JSON'
[
  {"id":"otimizado-recorte","casos":["queda/cima4/1000/3d"]},
  {"id":"otimizado-descarte","casos":["queda/cima4/1000/3d"]},
  {"id":"otimizado-aa","casos":["queda/cima4/1000/3d"]}
]
JSON
cat > "$F34_TEMP/queda.json" <<'JSON'
[
  {"id":"original-recorte","casos":["queda/cima4/1000/3d"]},
  {"id":"original-descarte","casos":["queda/cima4/1000/3d"]},
  {"id":"aa","casos":["queda/cima4/1000/3d"]}
]
JSON
