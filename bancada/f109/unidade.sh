#!/usr/bin/bash
set -eu
cd "$(dirname "$0")"
t=$(realpath ../../..)
awk '{exit ($1>60)}' /proc/loadavg
systemd-run --user --collect --unit="gude-f109-$1" --working-directory="$PWD" -p "StandardOutput=append:$t/$1.log" -p "StandardError=append:$t/$1.log" /usr/bin/bash "$PWD/carga.sh" "$1" /usr/bin/bash "$PWD/$1.sh" "$t" "${@:2}"
