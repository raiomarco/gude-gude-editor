source a/perfil.sh
p=sw
for taxa in 4 1; do
 for ordem in 1 2; do
  repos=(baseworker worker base antes)
  if [[ $ordem == 2 ]];then repos=(antes base worker baseworker); fi
  for repo in "${repos[@]}"; do
   arq=dados/tempo-$taxa-$ordem-$repo.json
   if [[ -s $arq ]];then continue;fi
   echo "$(date -Is) $arq"
   rodar a/tempo.mjs "$repo" "$p" tudo-caro "$ordem" "$taxa" |tee -a /dev/stderr|tail -1 > "$arq.part"
   jq -e '.marcas.lido>0' "$arq.part" >/dev/null
   mv "$arq.part" "$arq"
  done
 done
done
