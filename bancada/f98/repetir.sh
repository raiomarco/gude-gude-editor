#!/usr/bin/bash
set -euo pipefail
t=$1
serie=$2
nome=$3
tam=$4
historico="$t/dados/$serie-$nome-$tam.json"
python3 -I - "$serie" "$nome" "$tam" "$historico" <<'PY'
import json,sys
serie,nome,tam,historico=sys.argv[1:]
dados=[json.loads(l) for l in open("dados/"+serie+".jsonl")]
def caso(d):
    c=d.get("caso",{})
    return c.get("nome")==nome and f"{c['w']}x{c['h']}"==tam
ref,=[d for d in dados if d["tipo"]=="referencia" and caso(d)]
alvo,=[d for d in dados if d["tipo"]=="tomada" and caso(d)]
assert alvo["falta"] and sum(d["tipo"]=="base-extra" and caso(d) for d in dados)==300
with open(historico,"w") as f: json.dump(ref,f)
PY
[[ $serie =~ ^f73-a-w([01])-([29])$ ]]
bash unidade.sh "lote-$serie-$nome-$tam" env R6C_TAMANHOS="$tam" R6C2_ISOLAR=1 R6C2_HISTORICO="$historico" \
  R6C2_TOMADAS=30 R6C2_LOTE=3 R6C2_LADOS=v27,candidata \
  bash "$t/navegador.sh" "$t" f73 a "${BASH_REMATCH[1]}" "${BASH_REMATCH[2]}" "${nome##*-}" "^$nome$"
