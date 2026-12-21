#!/bin/bash
# Execute da raiz da bancada, com as árvores já extraídas.
set -eu
f=bancada/f135c
d=$PWD/$f/dados
r=$(realpath "$1")
shift
mkdir -p "$d"
for nome; do
  export ATRASO=500
  case $nome in
    ganho0|ganho500) export ATRASO=${nome#ganho}; set -- "$f/rodar.sh" ganho "$r" software ;;
    corrida0|corrida500) export ATRASO=${nome#corrida}; set -- "$f/rodar.sh" corrida "$r" software 1 tudo-caro ;;
    software|rtx) set -- "$f/rodar.sh" imagem "$r" "$nome" ;;
    lados) set -- node "$f/lados.mjs" "$r" ;;
    fisica) set -- bash "$f/fisica.sh" "$r/B" ;;
    *) exit 2 ;;
  esac
  systemd-run --user --wait --collect --unit="gude-f135c-$nome" --working-directory="$PWD" \
    --setenv="ATRASO=$ATRASO" -p StandardOutput="truncate:$d/$nome.log" \
    bash "$f/carga.sh" "$nome" "$@"
done
