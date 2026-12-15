set -euo pipefail
cd "$1"
RECUPERAR=1 ALVOS='17 trio' bash r/dirigir.sh "$1" r5 rtx 1 2 1 '^nada' >e/recuperacao.jsonl
RECUPERAR=lista ALVOS='14 trio' bash r/dirigir.sh "$1" r5 rtx 1 2 0 '^nada' >e/lista.jsonl
