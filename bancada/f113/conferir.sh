#!/usr/bin/bash
# Verificação offline a partir de aud/f113, com o histórico das árvores.
set -euo pipefail
# O manifesto da demo usa ordem de bytes, inclusive na unidade systemd.
export LC_ALL=C.UTF-8
t=$(mktemp -d /tmp/gude-f113-conferir.XXXXXXXX)
trap 'find "$t" -depth -delete' EXIT
mkdir -p "$t/roteiros"
ln -s "$PWD/bancada/f113/dados" "$t/dados"
git archive 3210199 bancada/r8c/roteiros | tar -xC "$t/roteiros" --strip-components=3
sed -i 's/cea94e1010d961232c3e26d91ea0de82e89781f3/96a7ae80355789431e8aa210461080595112f09d/g;s/cea94e1/96a7ae80355789431e8aa210461080595112f09d/g;s/d5ab8728/2b5a2c8d552c1bfabbaa947c8ffeb6ce5e7c0ec5/g;s/gude-r8c/gude-f113/g' "$t/roteiros/"*
# O placar roda por último. Mesmo em caso de reprovação queremos comparar
# a tabela inteira e verificar os controles e os pixels antes de sair.
sed -i 's/"-C", roteiros, /"-C", Path.cwd(), /; /^conferir("placar.py"/d' "$t/roteiros/conferir-arquivo.py"
python3 -I "$t/roteiros/conferir-arquivo.py"
cd "$t/dados"
diff -u controle-base.log controle-candidata.log
diff -u controle-base.log controle-worker.log
[[ $(grep -c ^DIFERENTE controle-base.log) == 2 ]]
diff -u <(jq -c 'del(.worker)' checkpoint-principal.jsonl) <(jq -c 'del(.worker)' checkpoint-worker.jsonl)
jq -es 'length==6 and all(.[]; .worker and .passos==300)' checkpoint-worker.jsonl
diff -u <(jq -c 'del(.marco)' recuos.log) <(jq -c 'del(.marco)' recuos-sem-pedido.log)
jq -es '.[0].marco==null and .[1].marco==29 and .[2].passoFinal==52' recuos-sem-pedido.log
node "$OLDPWD/bancada/f113/resumir-memoria.mjs" . | diff -u memoria.tsv -
rc=0
python3 -I "$t/roteiros/placar.py" imagens --final > "$t/frequencias.tsv" || rc=$?
diff -u imagens/frequencias.tsv "$t/frequencias.tsv"
node "$OLDPWD/bancada/f113/pixels.mjs" imagens | diff -u pixels.tsv -
echo "Registros conferidos. Código de saída do placar de imagem: $rc"
exit "$rc"
