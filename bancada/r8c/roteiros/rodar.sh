set -euo pipefail
t=$1
cd "$t"
while ! awk '{exit ($1>60)}' /proc/loadavg || grep -q '^gude[[:space:]]' ~/liderancas/carga.tsv;do timeout 30 sleep 30 || true; done
systemd-run --user --wait --unit=gude-r8c-verificar --collect --working-directory="$t" -p StandardOutput="append:$t/verificar.log" -p StandardError=inherit bash "$t/r/carga.sh" verificar env ALVOS=opt bash "$t/visual/r/perfil.sh" "$t/visual" r5 rtx 1 2 1 'sonda-v295/parede-em-pedacos'
bash "$t/r/fila.sh" "$t" matriz
