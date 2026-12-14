#!/bin/bash
set -euo pipefail
test ! -e dados/encaixe.jsonl
bash unidade.sh encaixe env F98_MISTURA=64c88674,77171536,b979c517,4412a666,5482f003 bash serie.sh encaixe 12 3 v27 0.1,0,0.1
