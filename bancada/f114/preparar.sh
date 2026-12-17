#!/usr/bin/bash
set -euo pipefail
t=${1:?diretório temporário}
mkdir -p "$t/r"
git archive 3210199 bancada/r8c/roteiros | tar -xC "$t/r" --strip-components=3
sed -i 's/gude-r8c/gude-f114/g;s/R8c /F114 /g' "$t"/r/{lancar,carga}.sh
git archive 4b6a906 bancada/f111 | tar -xC "$t"
sed "s@bancada/f111/@$t/bancada/f111/@g" "$t/bancada/f111/preparar.sh" > "$t/preparar.sh"
bash "$t/preparar.sh" "$t/visual"
python3 -I "$t/r/visual.py" "$t/visual"
sed -i 's/gude-r8c/gude-f114/g' "$t/visual/r/perfil.sh"
for dpr in 1 2; do
  s=f73-rtx-$dpr-2-w1
  git show "86ca243:bancada/f113/dados/imagens/$s.jsonl.gz" | gzip -dc > "$t/visual/e/$s.jsonl"
done
git rev-parse cea94e1 > "$t/visual/opt.worker"
cp "$t/visual/opt.worker" "$t/visual/opt.sha"
cat "$t/visual/base.sha"
