#!/usr/bin/bash
set -euo pipefail
t=$1
candidata=$2
case "$t" in /tmp/gude-r6c-*) ;; *) exit 64 ;; esac
roteiros=$(cd "$(dirname "$0")" && pwd)
mkdir -p "$t"
for pasta in bancada295 base candidata dados oficial-origem f93-origem f85-origem cortes; do
  mkdir "$t/$pasta"
done
git archive 6b8e269 bancada | tar -xf - -C "$t/bancada295"
git archive b340a53 | tar -xf - -C "$t/base"
git archive "$candidata" | tar -xf - -C "$t/candidata"
git archive c31d9cb bancada/otimizado-2.9/roteiros | tar -xf - -C "$t/oficial-origem"
git archive 560faeb bancada/f93/roteiros | tar -xf - -C "$t/f93-origem"
git archive 66a2cea bancada/f85-seis-cortes/roteiros | tar -xf - -C "$t/f85-origem"
bash "$t/oficial-origem/bancada/otimizado-2.9/roteiros/preparar.sh" "$t/oficial"
bash "$t/f85-origem/bancada/f85-seis-cortes/roteiros/preparar.sh" "$t/cortes/f85-exec"
for f in "$t/f93-origem/bancada/f93/roteiros/"*.py; do cp "$f" "$t/"; done
cp -r "$roteiros/extras" "$t/extras"
for f in "$roteiros/"*; do
  if [[ -f $f ]]; then cp "$f" "$t/"; fi
done
python3 -I "$t/adaptar-integrada.py"
python3 -I "$t/preparar-imagem.py"
python3 -I "$t/adaptar-r6c.py" "$t"
python3 -I "$t/conjunto-cortes.py" "$t/cortes/f85-exec/prova/f81/3d/medir-f85.mjs"
python3 -I "$t/ajustar-roteiros.py" "$t"
python3 -I "$t/concorrencia-f73.py" "$t"
cp "$t"/extras/pagina-checkpoints.mjs "$t/checkpoints/scripts/pagina.mjs"
cp "$t"/extras/browser-checkpoints.mjs "$t/checkpoints/scripts/browser-f94.mjs"
cp "$t"/extras/pixels-r5.mjs "$t/oficial/bancada/rodada-v2.9/pixels.mjs"
cp "$t"/extras/pagina-r5.mjs "$t/oficial/bancada/rodada-v2.9/pagina.mjs"
ln -s "$t/bancada295/bancada" "$t/bancada"
mkdir -p "$t/checkpoints/fontes" "$t/checkpoints/refs" "$t/editor-dados"
ln -s "$t/base" "$t/checkpoints/fontes/a"
ln -s "$t/bancada295/bancada" "$t/checkpoints/refs/bancada"
ln -s "$t/bancada295/bancada" "$t/editor-dados/bancada"
for dir in checkpoints editor-dados; do
  ln -s "$t/base" "$t/$dir/c"
  ln -s "$t/candidata" "$t/$dir/d"
done
chmod +x "$t/chromium.sh"
ln -s "$t/chromium.sh" "$t/checkpoints/scripts/chromium.sh"
ln -s "$t/chromium.sh" "$t/editor/chromium.sh"
node "$t/gerar-pista-v295.mjs" "$t"
node "$t/catalogo.mjs" > "$t/dados/catalogo.log"
node "$t/checkpoints/scripts/pistas.mjs" > "$t/dados/bandeiras.log"
printf '%s\n' "$candidata" > "$t/candidata.sha"
