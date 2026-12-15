#!/usr/bin/bash
# Executar da raiz de aud/f110 em uma pasta absoluta vazia.
set -euo pipefail
t=${1:?}
mkdir -p "$t"/{base,tmp,ref,e}
git archive ed15733 bancada/r8b-2 | tar -xC "$t"
ln -s "$PWD" "$t/aud"
ln -s bancada/r8b-2/roteiros "$t/r"
ln -s bancada295/bancada/rodada-v2.9 "$t/r5"
ln -s f85/prova/f81/3d "$t/f"
git archive 39535c1 bancada | tar -xC "$t/ref"
git archive d0b95ec | tar -xC "$t/base"
git rev-parse d0b95ec > "$t/base.sha"
python3 -I "$t/r/worker.py" "$t" | diff - "$t/bancada/r8b-2/resultados/controle-worker.txt"
bash "$t/r/preparar.sh" "$t"
python3 -I "$t/r/ajustar.py" "$t"
for modulo in grade arena recuperacao central concorrencia versao; do python3 -I "$t/r/$modulo.py" "$t"; done
bash bancada/f110/adaptar.sh "$t"
