set -euo pipefail
a=$PWD/bancada/f131b
t=/tmp/gude-f131
export a t v=$t/visual
nome=$1
shift
exec 9>"$t/b/unidade.lock"
flock -n 9
while ! awk '{exit ($1>60)}' /proc/loadavg; do sleep 15; done
registro(){ python3 "$a/carga.py" "$1" "$HOME/liderancas/carga.tsv" "$nome" "$$"; }
trap 'registro sai' EXIT
registro entra
"$@"
