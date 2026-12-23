#!/bin/bash
# fisica.sh <E|D|mutante> <cheia|nunca|sorteio> <semente> [parte/partes=1/1] [processos=4]
# Os 57 casos da referência da v2.97 pelo conferir.mjs. A última linha diz o resultado; sai com 1 se algum caso diferir ou faltar.
T=${T:-/tmp/gude-f143b}; export T; v=$1 modo=$2 sem=$3 parte=${4:-1/1} par=${5:-4}; export v modo sem
[ -n "$sem" ] && [ -d "$T/W-$v" ] || { echo "uso: fisica.sh <E|D|mutante> <cheia|nunca|sorteio> <semente> [parte/partes] [processos]"; exit 2; }
case $modo in cheia) limpar=;; nunca) limpar=tudo;; sorteio) limpar=isolamento;; *) echo "modo: cheia, nunca ou sorteio"; exit 2;; esac; export limpar
S=$T/saida/$v-$modo-$sem; export S; mkdir -p "$S"; cd "$T/ref" || exit 2
lista=$(awk -v p="${parte%/*}" -v n="${parte#*/}" '(NR - 1) % n == p - 1' "$T/casos.txt")
echo "$lista" | xargs -P"$par" -n1 bash -c 'b=$S/${0%.json}
  F143_MODO=$modo F143_SEMENTE=$sem F143_SEM_CELULAS=$limpar F143_CONTAS=$b.contas node --no-warnings bancada/conferir.mjs comparar $T/W-$v $T/casos/$0 > $b.log 2>&1'
node "$T/somar.mjs" "$S" "$modo" "$v" $lista
