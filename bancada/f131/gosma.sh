#!/usr/bin/bash
set -euo pipefail
t=$1 a=$2
bash "$a/fisica.sh" "$t" "$a" gosma
bash "$a/batalha.sh" "$t" "$a" gosma
bash "$a/imagem.sh" "$t" "$a" gosma
bash "$a/repinturas.sh" "$t" "$a"
