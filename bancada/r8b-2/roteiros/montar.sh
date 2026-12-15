#!/usr/bin/bash
# Rodar desde a raiz da auditoria, com o diretório temporário absoluto e vazio.
set -euo pipefail
t=${1:?Pasta temporária}
mkdir -p "$t"/{ref,base,tmp,e}
ln -s "$PWD" "$t/aud"
ln -s "$PWD/bancada/r8b-2/roteiros" "$t/r"
ln -s bancada295/bancada/rodada-v2.9 "$t/r5"
ln -s f85/prova/f81/3d "$t/f"
git archive 39535c1 bancada | tar -xC "$t/ref"
git archive d0b95ec | tar -xC "$t/base"
bash "$t/r/arvores.sh" "$t" > "$t/e/mesclas.txt"
for n in 13 14 17;do
  mkdir "$t/$n"
  git archive "$(cat "$t/$n.sha")" | tar -xC "$t/$n"
done
python3 -I "$t/r/worker.py" "$t" > "$t/e/controle-worker.txt"
node --check "$t/externo-worker.js"
bash "$t/r/preparar.sh" "$t"
python3 -I "$t/r/ajustar.py" "$t"
for modulo in grade arena recuperacao central concorrencia versao; do python3 -I "$t/r/$modulo.py" "$t"; done
node --check "$t/r5/provar.mjs"
node --check "$t/f/provar.mjs"
