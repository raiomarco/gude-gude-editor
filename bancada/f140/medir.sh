#!/bin/bash
set -eu
raiz=$1
pares=(A1:base:a1 A2:a1:a2 A3:a2:a A:base:a B:reuso:b)
if [[ ${2:-} = direta ]]; then pares=(direta:reuso:b); fi
for par in "${pares[@]}"; do
  IFS=: read -r etapa antes depois <<<"$par"
  for pista in tudo-caro canhoes-198; do
    for trio in {1..7}; do
      lados=(A B Ap)
      if (( trio % 2 == 0 )); then lados=(Ap B A); fi
      for lado in "${lados[@]}"; do
        ramo=$antes
        if [[ $lado = B ]]; then ramo=$depois; fi
        bash bancada/f140/carga.sh "$etapa-$pista-$trio-$lado" node bancada/f140/tomada.mjs "$raiz" "$etapa" "$pista" "$trio" "$lado" "$ramo"
      done
    done
  done
done
