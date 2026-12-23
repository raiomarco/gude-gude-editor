#!/bin/bash
# lotes independentes, 4 processos por vez. uso: provas.sh <I|E> <saida.jsonl>
set -eu
cd "$(dirname "$0")/../.."
arv=$1; saida=$2
lotes() {   # pista edicoes-por-lote lotes
  for s in $(seq 1 "$3"); do echo "$1 $s $2"; done
}
{
  if [ "$arv" = I ]; then
    for p in tudo-caro cima4 canhoes-198; do lotes $p 100 6; done
    for p in funis longa roletas diagonal diagonal-200 diagonal-602; do lotes $p 100 2; done
    n=400
  else
    for p in tudo-caro cima4 canhoes-198 funis longa roletas diagonal diagonal-200 diagonal-602; do lotes $p 25 1; done
    n=100
  fi
  for p in cima1 cima2 cima3 canhoes-4 canhoes-8 canhoes-16 apocalipse botao-e-porta bumper-e-caixa canhoes-cruzados funil-com-pinos pecas-v25 portal-e-encontro bumper-espelho bumper-lado portal-s portal-legado parede-em-pedacos ccd-rapidas leitura-copia arena-tamanho arena-turbo arena-fixa arena-quique-zero arena-quebra leitura-portal; do lotes $p $n 1; done
} | xargs -P4 -L1 node bancada/f144/prova.mjs "$arv" > "$saida"
