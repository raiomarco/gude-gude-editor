#!/usr/bin/bash
set -euo pipefail
t=${1:?diretório em /tmp}
opt=96a7ae80355789431e8aa210461080595112f09d
pages=2b5a2c8d552c1bfabbaa947c8ffeb6ce5e7c0ec5
mkdir -p "$t/r" "$t/antes"
git archive 3210199 bancada/r8c/roteiros | tar -xC "$t/r" --strip-components=3
git archive cea94e1 | tar -xC "$t/antes"
sed -i "s/cea94e1010d961232c3e26d91ea0de82e89781f3/$opt/g; s/cea94e1/$opt/g; s/d5ab8728/$pages/g; s/gude-r8c/gude-f113/g; s/R8c /F113 /g" "$t/r/"*
sed -i '/^cp -r bancada\/r8c\/roteiros/d' "$t/r/montar.sh"
sed -i 's/otimizado-2.97/otimizado-2.97-b/g;s@aud/r8c/bancada/r8c@aud/f113/bancada/f113@g;s/replace(.2.95.,.2.97.)/&.replace("pages-2.97`","pages-2.97-b`")/' "$t/r/pages.py"
bash "$t/r/montar.sh" "$t"
LC_ALL=C.UTF-8 bash "$t/r/conferir-pages.sh" "$t" > "$t/e/pages.txt"
# A demo verifica assinaturas sob relógio real.
sed -i '2a while ! awk \x27{exit ($1>=10)}\x27 /proc/loadavg; do sleep 10; done' "$t/r/pages.sh"
# A branch bancada não traz as pistas de estresse. Usar as mesmas da R8c.
for a in ensaio/checkpoints/refs ensaio/editor-dados; do
  ln -sfn "$t/ensaio/bancada295/bancada" "$t/$a/bancada"
done
