set -eu
uptime
awk '{exit $1>60}' /proc/loadavg
systemd-run --user --collect --unit=gude-f130-$1-$$ -p AllowedCPUs=8-15 --working-directory=/tmp/gude-f130 --setenv=PATH="$PATH" bash "$PWD/bancada/f130/carga.sh" "$@"
