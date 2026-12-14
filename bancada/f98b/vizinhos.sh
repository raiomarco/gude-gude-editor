#!/bin/bash
set -euo pipefail
test ! -e dados/vizinhos.jsonl
bash unidade.sh vizinhos env F98_MISTURA=normal2,queda1,77171536,maratona2,4412a666 bash serie.sh vizinhos 8 3 v27 0,0.1,35.4,0.2
