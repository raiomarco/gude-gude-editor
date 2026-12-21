set -eu
export ALVOS=antes TAMANHOS=1280x720
bash "$PWD/visual/r/perfil.sh" "$PWD/visual" f73 rtx 1 9 0 '^cima4-normal-' >dados/piloto.jsonl
