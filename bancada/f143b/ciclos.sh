#!/bin/bash
# ciclos.sh <E|D|mutante> <sorteio|nunca> <semente> [parte/partes=1/4] [processos=4]
# As 22 pistas: checkpoint, Recomeçar, duas simulações, queda e canhões, contra a v2.97 a cada passo.
T=${T:-/tmp/gude-f143b}; export T; v=$1 modo=$2 sem=$3 parte=${4:-1/4} par=${5:-4}; export v modo sem
[ -n "$sem" ] && [ -d "$T/$v" ] || { echo "uso: ciclos.sh <E|D|mutante> <sorteio|nunca> <semente> [parte/partes] [processos]"; exit 2; }
longas="diagonal-602 diagonal-200 diagonal tudo-caro cima4 longa"
lista=$({ tr ' ' '\n' <<< "$longas"; tr ' ' '\n' < "$T/pistas.txt" | grep -vxF "$(tr ' ' '\n' <<< "$longas")"; } | awk -v p="${parte%/*}" -v n="${parte#*/}" '(NR - 1) % n == p - 1')
[ -z "$PISTAS" ] || lista=$(tr ' ' '\n' <<< "$PISTAS")
cd "$T" || exit 2
echo "$lista" | xargs -P"$par" -n1 bash -c 'node --no-warnings ciclos.mjs ref V $v $0 $sem $modo > saida-c/$v-$modo-$sem-$0.txt 2>&1'
node somar.mjs saida-c "$modo" "$v" $(for p in $lista; do echo "$v-$modo-$sem-$p"; done)
