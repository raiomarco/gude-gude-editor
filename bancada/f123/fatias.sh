source a/perfil.sh
for id in cima1 tudo-caro cima4 cima2 cima3 apocalipse pecas-v25; do
 for p in rtx sw; do
  echo "$p $id"
  rodar a/fatias.mjs base "$p" "$id" |tee -a /dev/stderr|tail -1 > "dados/fatias-$p-$id.json"
 done
done
