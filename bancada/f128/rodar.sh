set -eu
t=/tmp/gude-f128
uptime
awk 'NR==1{exit ($1>60)}' /proc/loadavg
systemd-run --user --unit=gude-f128-$1-$$ --collect -p AllowedCPUs=8-15 --working-directory="$t" --property="StandardOutput=append:$t/$1.log" --property=StandardError=inherit bash "$t/a/carga.sh" "$1" bash "$t/a/$1.sh"
