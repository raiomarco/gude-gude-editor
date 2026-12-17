#!/usr/bin/bash
set -euo pipefail
t=$1
lado=$2
total=${3:-300}
cd "$t"
case $lado in base|opt) ;; *) exit 2;; esac
export LADO=$lado
mkdir -p "$t/$lado"
cp r/controles.py "$t/$lado/"
sed -e '1i import {loadavg} from "node:os";' \
    -e 's/tomar("base")/tomar(process.env.LADO)/' \
    -e 's/tipo:"controle",/tipo:"controle",nome:process.env.LADO,load1:loadavg()[0],/' \
    r/controles.mjs > "$t/$lado/controles.mjs"
sed -i "s@dest=t/'e/controles'@dest=t/'e/$lado'@" "$t/$lado/controles.py"
for tipo in 1-911x697 2-1280x720 2-911x697; do
  d=${tipo:0:1}
  i=72
  if [[ $tipo == 2-1280x720 ]]; then i=64; fi
  while ! awk '{exit ($1>60)}' /proc/loadavg; do sleep 15; done
  date -Is
  cat /proc/loadavg
  python3 -I "$t/$lado/controles.py" "$t/visual" "f73-rtx-$d-2-w1" "tudo-caro-normal-$tipo" "$i" "$total" 0
done
date -Is
