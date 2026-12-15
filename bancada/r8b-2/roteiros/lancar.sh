set -eu
t=$1
nome=$2
shift 2
awk '{exit ($1>60)}' /proc/loadavg
systemd-run --user --unit="gude-r8b2-$nome" --collect --working-directory="$t" /usr/bin/bash "$t/r/carga.sh" "$nome" taskset -c 8-15 /usr/bin/bash "$t/r/$nome.sh" "$t" "$@"
