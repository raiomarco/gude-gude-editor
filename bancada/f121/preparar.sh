#!/usr/bin/bash
set -euo pipefail
t=$1 a=$2
cd "$a/../.."
v=$t/visual
mkdir -p "$t"
if [[ ! -d $t/base ]]; then
  git archive d0b95ec --prefix=base/ | tar -xC "$t"
  git archive 39535c1 bancada | tar -xC "$t"
fi

git archive 3210199 bancada/r8c/roteiros | tar -xC "$t"
git archive 4b6a906 bancada/f111 | tar -xC "$t"
if [[ ! -d $v ]]; then
  sed "s@bancada/f111/@$t/bancada/f111/@g" "$t/bancada/f111/preparar.sh" > "$t/preparar.sh"
  bash "$t/preparar.sh" "$v"
fi
n=direita
git rev-parse 217e8843 > "$v/$n.sha"
git merge-tree --write-tree 217e8843 7bf25bc > "$v/$n.worker"
git archive 217e8843 --prefix=direita/ | tar -xC "$t"
printf 'direita-297\t%s\tworker-testar\t%s\t%s\n' "$(cat "$v/$n.sha")" "$(git rev-parse 7bf25bc)" "$(cat "$v/$n.worker")" > "$a/dados/mesclas.tsv"
python3 -I "$t/bancada/r8c/roteiros/visual.py" "$v"
sed -i 's/gude-r8c/gude-f121/g' "$v/r/perfil.sh"
for grupo in f r5; do
  cp "$a/comparar-imagem.mjs" "$v/$grupo/"
  sed -i 's/let trio=false;/let trio=false, tamanho, referencia;/;s/function novaCena() {/function novaCena(n, inicial) { tamanho=n; referencia=inicial;/;s/fila.length===3/fila.length===tamanho/;s/q.resolve(!iguais)/q.resolve(!iguais || (referencia \&\& hash!==referencia[i]))/;s/90000/180000/' "$v/$grupo/captura.mjs"
  node --check "$v/$grupo/provar.mjs"
done
python3 -I "$a/adaptar.py" "$v"
python3 -I "$a/cpus.py" "$v"
node "$a/porteira.mjs" "$v"
node "$a/repintar.mjs" "$v"
node "$a/entradas.mjs" "$v"
bash "$a/navegador.sh" "$t"
