#!/usr/bin/bash
set -euo pipefail
t=$1
shift
exec >> "$t/controles.log" 2>&1
while systemctl --user is-active -q gude-f98c-serie.service; do
  if grep -qs 'Finished with result:' dados/r5-b-w0-9-dpr2.err && ! test -e dados/ganho-a.err && awk 'NR==1 {exit ($1>=10)}' /proc/loadavg; then
    sleep 30 & wait $!
  elif grep -qs 'Finished with result:' dados/r5-b-w0-9-dpr2.err && ! test -e dados/ganho-a.err; then
    break
  else
    sleep 15 & wait $!
  fi
done
for serie in "$@"; do
  echo "$(date -Is) $serie"
  bash repetir.sh "$t" "$serie"
done
date -Is
