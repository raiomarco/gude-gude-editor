#!/usr/bin/bash
set -euo pipefail
raiz=$1
case "$raiz" in /tmp/gude-r6b2-*) ;; *) exit 2;; esac
mkdir -p "$raiz"
mkdir -p "$raiz"/{bancada295,base,leituras-rapier,montagem-editor,reuso-editor,avisos-indice}
git archive 6b8e269 bancada | tar -xf - -C "$raiz/bancada295"
git archive b340a53 | tar -xf - -C "$raiz/base"
for nome in leituras-rapier montagem-editor reuso-editor avisos-indice; do
  git archive "v295/$nome" | tar -xf - -C "$raiz/$nome"
done
