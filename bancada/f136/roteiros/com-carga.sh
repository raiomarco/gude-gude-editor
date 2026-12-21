#!/usr/bin/bash
set -euo pipefail

if [[ $# -lt 3 ]]; then
  echo "Uso: com-carga.sh <o-que> <descricao> <comando> [args...]" >&2
  exit 2
fi

oque="$1"
desc="$2"
shift 2

carga="$HOME/liderancas/carga.tsv"
mypid="$$"
id="gude-f136-${oque}-${mypid}"

exec 9>"${carga}.lock"
exec 8>>"${carga}"

while true; do
  flock -x 9
  flock -x 8
  load_ok=0
  awk 'NR == 1 { exit ($1 > 60) }' /proc/loadavg && load_ok=1 || load_ok=0
  f136_livre=0
  python3 -I - "$carga" <<'PY' && f136_livre=1 || f136_livre=0
import os, sys
path = sys.argv[1]
with open(path, "r+", encoding="utf-8", errors="replace") as f:
    lines = f.readlines()
    kept = []
    busy = False
    changed = False
    for line in lines:
        parts = line.rstrip("\n").split("\t")
        if len(parts) >= 2 and parts[0] == "gude" and parts[1].startswith("gude-f136-"):
            pid_str = parts[4].strip() if len(parts) >= 5 else ""
            if pid_str.isdigit():
                try:
                    os.kill(int(pid_str), 0)
                    busy = True
                    kept.append(line)
                except ProcessLookupError:
                    changed = True
                    continue
                except PermissionError:
                    busy = True
                    kept.append(line)
            else:
                changed = True
                continue
        else:
            kept.append(line)
    if changed:
        f.seek(0)
        f.writelines(kept)
        f.truncate()
        f.flush()
sys.exit(1 if busy else 0)
PY
  if [[ $load_ok -eq 1 && $f136_livre -eq 1 ]]; then
    break
  fi
  flock -u 8
  flock -u 9
  sleep 3
done

limpar() {
  local rc=$?
  flock -x 9 || true
  flock -x 8 || true
  python3 -I - "$carga" "$id" <<'PY' || true
import sys
path, target = sys.argv[1], sys.argv[2]
with open(path, "r+", encoding="utf-8", errors="replace") as f:
    lines = f.readlines()
    kept = [ln for ln in lines if not (ln.startswith("gude\t" + target + "\t"))]
    if len(kept) != len(lines):
        f.seek(0)
        f.writelines(kept)
        f.truncate()
        f.flush()
PY
  flock -u 8 || true
  flock -u 9 || true
  return $rc
}

trap limpar EXIT
trap 'exit 143' TERM
trap 'exit 130' INT

printf 'gude\t%s\t%s\t%s\t%s\n' "$id" "$(date -Is)" "$desc" "$mypid" >> "$carga"
flock -u 8
flock -u 9

"$@" 8>&- 9>&-
