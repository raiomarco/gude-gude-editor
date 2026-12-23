#!/usr/bin/bash
# Só para atribuição. A v2.97 intacta continua decidindo a prova.
set -euo pipefail
t=$1 a=$2
v=$t/visual
mkdir -p "$a/dados/diagnostico"
cd "$v"
sed -e 's|r5/provar.mjs|r5/diagnostico.mjs|' \
    -e 's|RGBA="$t/e/rgba"|RGBA="$t/e/diagnostico"|' \
    -e 's|R6B3_CONTROLE_WORKER=0|R6B3_CONTROLE_WORKER=1|' \
    -e 's|R6B1_BASE=$sha; continue|R6B1_BASE=7bf25bcb9138860082cd94c5825d9a6ac21dacce; continue|' r/perfil.sh > r/diagnostico.sh
sed -e 's/id !== "base" \&\& process.env.R6B1_WORKER/process.env.R6B1_WORKER/' \
    -e 's|from "./comparar-imagem.mjs"|from "./comparar-diagnostico.mjs"|' \
    -e '/^  if (nome === "desenho.js") {/a\    if(process.env.SEM_LIMPEZA==="1") { const alvo="if (d.limparSuperficie \&\& sim.passos === 0) ctx.clearRect(0, 0, w, h);"; assert(codigo.includes(alvo)); codigo=codigo.replace(alvo,""); }' \
    r5/provar.mjs > r5/diagnostico.mjs
sed 's/if(r5)for (let i=0;i<100;i++) await trio(porteira);/assert.fail("O diagnóstico divergiu");/' "$a/comparar-imagem.mjs" > r5/comparar-diagnostico.mjs
export ALVOS=direita
for custo in 2 9; do
  for modo in 0 1; do
    nome=software-1-$custo-w1-sem-limpeza-$modo
    destino="$a/dados/diagnostico/$nome.jsonl.gz"
    if [[ -s $destino ]]; then continue; fi
    while ! awk '{exit ($1>60)}' /proc/loadavg; do sleep 20; done
    echo "$(date -Is) $nome"
    SEM_LIMPEZA=$modo bash r/diagnostico.sh "$v" r5 software 1 "$custo" 1 '^dom/' > "$t/$nome.jsonl" 2> "$t/$nome.err"
    [[ $(grep -c '"tipo":"prova"' "$t/$nome.jsonl") == 3 ]]
    gzip -nc "$t/$nome.jsonl" > "$destino"
  done
done
