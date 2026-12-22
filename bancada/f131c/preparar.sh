#!/usr/bin/bash
set -euo pipefail
bash bancada/f131/mesclar.sh
t=/tmp/gude-f131c-t
a=$PWD/bancada/f131
v=$t/visual
mkdir -p "$t"
mkdir -p "$t"/{treze,gosma}
git archive dc2188303e828646003a54c7c738f80a70c9353d | tar -xC "$t/treze"
git archive f40f6e8bd0735df2fe32ab8da9b5064bae00fcbb | tar -xC "$t/gosma"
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
python3 -I "$t/bancada/r8c/roteiros/visual.py" "$v"
sed -i 's/gude-r8c/gude-f131/g' "$v/r/perfil.sh"
for n in treze gosma; do ln -s "$t/$n" "$v/$n"; done
for grupo in f r5; do
  cp "$a/comparar-imagem.mjs" "$v/$grupo/"
  sed -i 's/let trio=false;/let trio=false, tamanho, referencia;/;s/function novaCena() {/function novaCena(n, inicial) { tamanho=n; referencia=inicial;/;s/fila.length===3/fila.length===tamanho/;s/q.resolve(!iguais)/q.resolve(!iguais || (referencia \&\& hash!==referencia[i]))/;s/90000/180000/' "$v/$grupo/captura.mjs"
  node --check "$v/$grupo/provar.mjs"
done
node "$a/porteira.mjs" "$v"
source "$a/ampliar.sh"
node "$a/repintar.mjs" "$v"
node "$a/entradas.mjs" "$v"
for n in treze gosma; do
  ref=dc2188303e828646003a54c7c738f80a70c9353d
  if [[ $n == gosma ]]; then ref=f40f6e8bd0735df2fe32ab8da9b5064bae00fcbb; fi
  echo "$ref" | tee "$v/$n.sha" > "$v/$n.worker"
done
sed -i '/^cd "\$t\/aud"/a node "$PWD/bancada/f131/repinturas.mjs" "${t%/visual}" "$PWD/bancada/f131" >> "${t%/visual}/repinturas.log" 2>\&1 || echo "Repintura pendente" >> "${t%/visual}/repinturas.log"' "$v/r/perfil.sh"
