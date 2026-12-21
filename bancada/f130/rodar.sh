set -eu
v=$PWD/visual
node instalar.mjs
export ALVOS=antes TAMANHOS=1280x720
bash "$v/r/perfil.sh" "$v" f73 rtx 1 9 0 '^cima4-normal-' > "dados/$1.jsonl"
