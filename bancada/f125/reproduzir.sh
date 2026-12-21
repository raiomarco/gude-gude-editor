#!/bin/bash
# Executar dentro de bancada/f125 com diretório de saída novo e absoluto.
set -euo pipefail
t=$1
[[ $t = /* && ! -e $t ]]
mkdir "$t"
for par in base:d0b95eca2013a2d4d6f1e82e060cbc415dc1d96b worker:7bf25bcb9138860082cd94c5825d9a6ac21dacce fina:77b641cd763054d9796d4d4d4a3e39d770780ab8 adiada:4267112d1c463b4ad4729019ef743a462699e5d7 fatias:21fac86fffe02bd3566997efc0333743e567c0fb dez:925df57e2c5a8f1b2e3e6e12a2c2ea7bd548f477 ref:39535c19b2e2a7419da390d8d965c381053ea816; do
  mkdir "$t/${par%:*}"
  git -C ../.. archive "${par#*:}" | tar -x -C "$t/${par%:*}"
done
cmp "$t/adiada/fisica.js" "$t/fatias/fisica.js"
cmp "$t/adiada/fisica.js" "$t/dez/fisica.js"
bash rodar.sh medir node tempo.mjs "$t" "$t/antes.jsonl" 1 base worker
bash rodar.sh pares node tempo.mjs "$t" "$t/pares.jsonl" 3 fina adiada
bash rodar.sh fatias node tempo.mjs "$t" "$t/fatias.jsonl" 3 fina fatias
bash rodar.sh dez node tempo.mjs "$t" "$t/dez.jsonl" 3 fina dez
bash rodar.sh grade node grade.mjs "$t" "$t/grade.tsv"
bash rodar.sh fisica bash fisica.sh "$t"
bash rodar.sh forcada bash forcada.sh "$t"
bash rodar.sh imagem env IMAGEM=1 node tempo.mjs "$t" "$t/imagem.jsonl" 1 base fina fatias dez
bash rodar.sh lento env IMAGEM=1 LENTO=1 node tempo.mjs "$t" "$t/lento.jsonl" 1 base fina fatias dez
cat "$t"/logs/*.log > "$t/fisica.log"
cat "$t"/forcados/*.log > "$t/forcada.log"
(cd "$t"; node "$OLDPWD/resumo.mjs" dez > linha.md; node "$OLDPWD/validar.mjs")
