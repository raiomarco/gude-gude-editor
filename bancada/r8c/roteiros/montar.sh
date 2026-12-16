#!/usr/bin/bash
# Rodar da raiz de aud/r8c. O diretório de ensaio deve estar vazio.
set -euo pipefail
t=${1:?diretório absoluto}
mkdir -p "$t"/{ensaio/{candidata,bancada295},e,base,opt}
cp -r bancada/r8c/roteiros "$t/r"
git archive 4b6a906 bancada/f111 | tar xf - -C "$t"
git archive 885435e bancada/r6c/roteiros | tar xf - -C "$t"
ln -s "$PWD" "$t/aud"
git archive d0b95ec | tar xf - -C "$t/base"
git archive cea94e1 | tar xf - -C "$t/opt"
git rev-parse cea94e1 > "$t/opt.sha"
git archive 39535c1 bancada | tar xf - -C "$t/ensaio/bancada295"
ln -s bancada295/bancada "$t/ensaio/bancada"
ln -s ../base "$t/ensaio/base"
ln -s ../e "$t/ensaio/dados"
cp "$t"/opt/*.js "$t/ensaio/candidata/"
cp "$t/r/fisica-worker.mjs" "$t/ensaio/"
cp "$t"/bancada/r6c/roteiros/{gerar-pista-v295.mjs,catalogo.mjs,recomecar-f93.mjs,estado-f93.mjs,worker-f93.mjs,recomecar.sh,recuo-worker.mjs} "$t/ensaio/"
# A preparação da F111 lê seus roteiros pelo diretório de trabalho.
sed "s@bancada/f111/@$t/bancada/f111/@g" "$t/bancada/f111/preparar.sh" > "$t/preparar.sh"
bash "$t/preparar.sh" "$t/visual"
cp "$t/opt.sha" "$t/visual/opt.sha"
cp "$t/opt.sha" "$t/visual/opt.worker"
python3 -I "$t/r/visual.py" "$t/visual"
python3 -I "$t/r/prefixo.py" "$t/visual"
bash "$t/r/extras.sh" "$t"
