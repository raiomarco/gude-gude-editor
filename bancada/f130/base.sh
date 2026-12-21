set -eu
cp visual/base.sha visual/antes.sha
node base.mjs
v=$PWD/visual
export ALVOS=antes TAMANHOS=1280x720 N=${N:-300}
bash "$v/r/perfil.sh" "$v" f73 rtx 1 9 0 '^cima4-normal-' > "dados/$1.jsonl"
