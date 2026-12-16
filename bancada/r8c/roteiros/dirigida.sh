set -euo pipefail
cd "$1"
bash r/dirigida.sh "$1"
ALVOS=opt bash r/perfil.sh "$1" cortes rtx 1 2 1 'portal-bumper-v295-queda' > e/piloto-cortes.jsonl
ALVOS=opt bash r/perfil.sh "$1" r5 rtx 1 2 1 'dom/760|arena|sonda-v295' > e/piloto-r5.jsonl
