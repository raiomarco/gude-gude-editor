#!/usr/bin/bash
set -euo pipefail
t=/tmp/gude-f109b
a=$PWD/bancada/f109b
v=$t/visual
mkdir -p "$t"
if [[ ! -d $t/base ]]; then
  git archive d0b95ec --prefix=base/ | tar -xC "$t"
  git archive 39535c1 bancada | tar -xC "$t"
fi
git archive 6035693 bancada/f109 | tar -xC "$t"
git archive 3210199 bancada/r8c/roteiros | tar -xC "$t"
git archive 4b6a906 bancada/f111 | tar -xC "$t"
if [[ ! -d $v ]]; then
  sed "s@bancada/f111/@$t/bancada/f111/@g" "$t/bancada/f111/preparar.sh" > "$t/preparar.sh"
  bash "$t/preparar.sh" "$v"
fi
for n in recorte canhao pouso quedas; do
  awk -v n="$n" '$1 ~ ("^" n "-") && $3=="worker-testar"{print $2}' "$a/dados/mesclas.tsv" > "$v/$n.sha"
  awk -v n="$n" '$1 ~ ("^" n "-") && $3=="worker-testar"{print $5}' "$a/dados/mesclas.tsv" > "$v/$n.worker"
  if [[ ! -d $t/$n ]]; then git archive "$(cat "$v/$n.sha")" --prefix="$n/" | tar -xC "$t"; fi
  [[ $(git merge-tree --write-tree "$(cat "$v/$n.sha")" 7bf25bc) == "$(cat "$v/$n.worker")" ]]
done
sed 's@/ref/bancada/@/bancada/@g' "$t/bancada/f109/micro.mjs" > "$t/paridade.mjs"
node "$t/paridade.mjs" "$t" sintaxe
python3 -I "$t/bancada/r8c/roteiros/visual.py" "$v"
sed -i 's/gude-r8c/gude-f109b/g' "$v/r/perfil.sh"
for grupo in f r5; do
  cp "$a/comparar-imagem.mjs" "$v/$grupo/"
  sed -i 's/let trio=false;/let trio=false, tamanho, referencia;/;s/function novaCena() {/function novaCena(n, inicial) { tamanho=n; referencia=inicial;/;s/fila.length===3/fila.length===tamanho/;s/q.resolve(!iguais)/q.resolve(!iguais || (referencia \&\& hash!==referencia[i]))/;s/90000/180000/' "$v/$grupo/captura.mjs"
  node --check "$v/$grupo/provar.mjs"
done
sed -i '/^cd "\$t\/aud"/a bash "$PWD/bancada/f109b/oportunidade.sh" "${t%/visual}" "$PWD/bancada/f109b"' "$v/r/perfil.sh"
node "$a/porteira.mjs" "$v"
node "$a/repintar.mjs" "$v"
node "$a/entradas.mjs" "$v"
