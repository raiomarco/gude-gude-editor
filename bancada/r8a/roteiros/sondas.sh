#!/usr/bin/bash
# Da raiz do repositório de auditoria, passe o diretório da bancada e uma pasta vazia.
set -euo pipefail
b=${1:?caminho absoluto da subpasta bancada}
t=${2:?pasta temporária absoluta}
for par in v296:d4de034 v297:d0b95ec r7a:5cd6889 antigo:d0b95ec corrigida:d0b95ec; do
  mkdir "$t/${par%:*}"
  git archive "${par#*:}" | tar -xC "$t/${par%:*}"
done
cd "$t"
cp v296/rapier2d-compat-0.14.0.es.js antigo/
sed -i 's/sim.batalha.empurrar(b, v0 || velocidadeEm(b.corpo, leitura))/sim.batalha.empurrar(b, b.corpo.linvel())/' corrigida/fisica.js
node -e 'const r=require(process.argv[1]); r.casos=r.casos.slice(1); console.log(JSON.stringify(r))' "$b/referencia-d4de034-v296.json" > cinco.json
for jogo in v297 v296 antigo r7a corrigida; do
  echo "=== $jogo"
  if [[ $jogo == v297 ]]; then
    if node "$b/conferir.mjs" comparar "$jogo" "$b/referencia-d4de034-v296.json" > estrita.txt 2>&1; then exit 1; fi
    grep -q 'ERR_ASSERTION' estrita.txt
    grep -E '^  (actual|expected):' estrita.txt
    node "$b/conferir.mjs" comparar "$jogo" cinco.json
  else
    node "$b/conferir.mjs" comparar "$jogo" "$b/referencia-d4de034-v296.json"
  fi
  node "$b/conferir.mjs" comparar "$jogo" "$b/referencia-d0b95ec-v296.json"
  node "$b/conferir.mjs" comparar "$jogo" "$b/referencia-d0b95ec-v297.json"
  node "$b/conferir.mjs" gravar-extra "$jogo" "$jogo.json" --v29 leitura-retida/2/1/1 leitura-solo/1/1/1 >/dev/null
  node -e 'for(const c of require("./"+process.argv[1]+".json").casos) console.log(c.pista,c.assinatura,c.resumos[0],JSON.stringify(c.observacao))' "$jogo"
  if [[ $jogo == v297 ]]; then cmp "$jogo.json" "$b/desvio-d0b95ec.json"
  else cmp "$jogo.json" v296.json
  fi
done
