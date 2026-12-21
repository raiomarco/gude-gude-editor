set -eu
uptime
awk '{exit $1>60}' /proc/loadavg
cp visual/base.sha visual/antes.sha
node f121.mjs
v=$PWD/visual
export ALVOS=antes TAMANHOS=1920x1080
bash "$v/r/perfil.sh" "$v" f73 rtx 2 2 0 '^cima4-normal-' > dados/f121.jsonl
