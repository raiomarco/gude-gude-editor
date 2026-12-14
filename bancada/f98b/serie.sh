#!/bin/bash
set -euo pipefail
a=/tmp/gude-f98b-aux
t=$a/serie
nome=$1
export F98_SERIE=$nome F98_N=$2 F98_LOTE=$3 F98_IDS=$4 F98_ESPERAS=$5 R6C2_ISOLAR=1
shift 5
mkdir -p dados "$a/png"
taskset -c 6 python3 -I -c 'import time
while True:
 t=time.monotonic()
 while time.monotonic()-t<0.025: pass
 time.sleep(0.075)' &
pid=$!
trap 'kill "$pid" || true; wait "$pid" || true' EXIT
if [[ -n ${F98_MISTURA:-} ]]; then
 export F98_PREFIXO=$a R6C_TAMANHOS=1920x1080
 for alvo in ${F98_MISTURA//,/ }; do mkdir -p "$a/png/$alvo"; done
 bash "$t/navegador.sh" "$t" f73 a 0 2 1 "^tudo-caro-normal-1$" > "dados/$nome.jsonl"
 exit 0
fi
for alvo in "$@"; do
 read -r chave worker custo dpr caso tamanho < <(grep "^$alvo " "$a/casos")
 export F98_PREFIXO=$a/png/$chave R6C2_HISTORICO=$a/$chave.json R6C_TAMANHOS=$tamanho
 mkdir -p "$F98_PREFIXO"
 until awk 'NR==1 {exit ($1>60)}' /proc/loadavg; do sleep 10; done
 bash "$t/navegador.sh" "$t" f73 a "$worker" "$custo" "$dpr" "^$caso$" > "dados/$nome-$alvo.jsonl"
done
