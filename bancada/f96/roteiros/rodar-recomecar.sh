#!/usr/bin/bash
set -euo pipefail
p=/tmp/gude-f96-provas
cd "$p"
node catalogo.mjs > catalogo.log
bash recomecar.sh grade-otim
