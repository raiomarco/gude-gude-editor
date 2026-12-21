set -eu
t=/tmp/gude-f128
v=$t/visual
cand=23e6ce6ff50eaa41bdc948336807afb4893b352a
for dir in worker antes;do
 git archive "$cand" --prefix="$dir/" |tar -xC "$t"
 echo "$cand" > "$v/antes.${dir/antes/sha}"
done
sed -i '/\.replace("trabalho.avancar();"/,+1c\            .replace("try { prepararDesenhoDoTeste(); }","try { prepararDesenhoDoTeste(); window.f69.pronta=!!teste.desenho; }");' "$v/f/provar.mjs"
sed -i 's/while(f69.pronta===false)/while(worker \&\& !f69.pronta)/' "$v/f/pagina-f85.mjs"
node --check "$v/f/provar.mjs"
