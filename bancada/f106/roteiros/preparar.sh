#!/usr/bin/bash
set -euo pipefail
t=$1
r=$t/roteiros
[[ $t = /tmp/gude-f106* ]]
mkdir -p "$t"/{base,ciclo,bancada295,f85,refs,tmp,evidencias}
git archive b340a53 | tar -xf - -C "$t/base"
git archive 26be235 | tar -xf - -C "$t/ciclo"
git archive 6b8e269 bancada | tar -xf - -C "$t/bancada295"
git archive 66f5c17 bancada/f100/roteiros | tar -xf - -C "$t/refs"
git archive 8f2ebea bancada/r6b2/roteiros | tar -xf - -C "$t/refs"
git archive 5a25273 bancada/r6b1/roteiros | tar -xf - -C "$t/refs"
git archive 66a2cea bancada/f85-seis-cortes/roteiros | tar -xf - -C "$t/f85"
bash "$t/f85/bancada/f85-seis-cortes/roteiros/preparar.sh" "$t/f85"
f="$t/refs/bancada/f100/roteiros"
python3 -I "$t/refs/bancada/r6b2/roteiros/preparar-imagem.py" "$t"
python3 -I "$f/preparar-imagem.py" "$t"
node --no-warnings "$f/gerar-pista-v295.mjs" "$t"
python3 -I "$r/parear.py" "$t"
conflito=$(git merge-tree --write-tree 26be235 6ff4580) || [[ $? = 1 ]]
git show "${conflito%%$'\n'*}:externo.js" > "$t/externo-fixture-6ff4580.js"
python3 -I "$r/unir-diagnostico.py" "$t/externo-fixture-6ff4580.js"
node --check "$t/externo-fixture-6ff4580.js"
git archive a732c14 bancada/testar-ciclo | tar -xf - -C "$t"
git archive 5093620 bancada/f94/roteiros | tar -xf - -C "$t/refs"
ln -s "$t/bancada295/bancada/pistas-estresse" "$t/bancada/pistas-estresse"
cp "$t/refs/bancada/f94/roteiros/adaptar-memoria.py" "$t/"
cp "$t/bancada295/bancada/rodada-v2.9/navegador.sh" "$t/chromium-memoria.sh"
sed -i 's/--unit="$R5_SCOPE"/--unit="$R5_SCOPE-$$"/' "$t/chromium-memoria.sh"
python3 -I "$t/adaptar-memoria.py"
python3 -I "$r/adaptar.py" "$t"
python3 -I "$r/falhas.py" "$t"
mkdir -p "$t/memoria"
git archive a630813 | tar -xf - -C "$t/memoria"
mkdir -p "$t/anterior"
git archive dda352a | tar -xf - -C "$t/anterior"
