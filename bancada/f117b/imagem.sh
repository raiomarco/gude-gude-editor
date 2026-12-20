#!/usr/bin/bash
set -euo pipefail
t=$1 a=$2 v=$1/visual
export ALVOS=cores
mkdir -p "$a/dados/imagem"
cd "$v"
for dpr in 1 2; do
 for perfil in rtx software; do
  for custo in 2 9; do
   for worker in 0 1; do
    nome=cortes-$perfil-$dpr-$custo-w$worker
    dest=$a/dados/imagem/$nome.jsonl.gz
    if [[ -s $dest ]]; then continue; fi
    modo=()
    if [[ $nome == cortes-rtx-1-2-w0 ]]; then modo=(--primeira); fi
    python3 -I "$a/adaptar.py" "$t" "${modo[@]}"
    while ! awk '{exit ($1>60)}' /proc/loadavg; do sleep 20; done
    echo "$(date -Is) $nome"
    bash r/perfil.sh "$v" cortes "$perfil" "$dpr" "$custo" "$worker" queda > "e/$nome.jsonl" 2> "$nome.err" || { tail -c1200 "$nome.err"; exit 1; }
    [[ $(grep -c '"tipo":"prova"' "e/$nome.jsonl") == 3 ]]
    gzip -nc "e/$nome.jsonl" > "$t/$nome.gz"
    mv "$t/$nome.gz" "$dest"
   done
  done
 done
done
echo "Imagem concluída $(date -Is)"
