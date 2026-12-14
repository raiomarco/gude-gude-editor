#!/bin/bash
set -euo pipefail
export F98_MISTURA=77171536,dfd4c640,5482f003,4412a666,64c88674,b979c517
for etapa in "$@"; do
 case $etapa in
    busca) n=12; lote=3; ids=v27,candidata ;;
    base1) n=150; lote=4; ids=v27 ;;
    base2) n=150; lote=3; ids=v27; export F98_MISTURA=64c88674,77171536,b979c517,dfd4c640,4412a666,5482f003 ;;
    inversao) n=30; lote=3; ids=v27; export F98_MISTURA=dfd4c640,77171536,4412a666,64c88674 ;;
    dupla) n=30; lote=2; ids=v27; export F98_MISTURA=dfd4c640,64c88674 ;;
    *) exit 64 ;;
 esac
 test ! -e "dados/$etapa.jsonl"
 bash unidade.sh "$etapa" env F98_MISTURA="$F98_MISTURA" bash serie.sh "$etapa" "$n" "$lote" "$ids" 0,0.1,35.4,0.2,1,0.1,35.4,0,0.1,2
done
