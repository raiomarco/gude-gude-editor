#!/bin/bash
# F148: os 57 casos de uma árvore, um processo por parte. uso: bash bancada/f148/fisica.sh <árvore> <partes> <saída> [processos]
set -u
A=$1; R=$2; S=$3/$(basename "$1"); mkdir -p "$S"
ls "$R"/referencia-*.json | xargs -P "${4:-2}" -I{} sh -c 'n=$(basename "$1" .json); node bancada/conferir.mjs comparar "$2" "$1" > "$3/$n.txt" 2>&1; echo "$n saida=$?"' _ {} "$A" "$S" | sort > "$S/saidas.log"
cat "$S/saidas.log"; ok=$(cat "$S"/referencia-*.txt | grep -c '^IGUAL'); dif=$(cat "$S"/referencia-*.txt | grep -c '^DIFERENTE')
echo "$(basename "$A"): iguais=$ok diferentes=$dif"; [ "$ok" = 57 ] && [ "$dif" = 0 ] && ! grep -qv 'saida=0$' "$S/saidas.log"
