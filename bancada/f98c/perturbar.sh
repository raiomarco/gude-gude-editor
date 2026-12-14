#!/usr/bin/bash
set -euo pipefail
export F98C_TEMPO=1
taskset -c 6 python3 -I -c 'import time
while True:
 inicio=time.monotonic()
 while time.monotonic()-inicio<0.025: pass
 time.sleep(0.075)' &
pid=$!
trap 'kill "$pid" || true; wait "$pid" || true' EXIT
"$@"
