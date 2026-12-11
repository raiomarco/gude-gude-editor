#!/usr/bin/bash
set -euo pipefail
p=/tmp/gude-f94-provas
node "$p/checkpoints/scripts/pistas.mjs" > "$p/log/catalogo-checkpoints.jsonl"
bash "$p/checkpoints/scripts/rodar-checkpoints.sh"
cp "$p/checkpoints/logs/checkpoints.jsonl" "$p/log/checkpoints.jsonl"
python3 -I - <<'PY'
from json import loads
from pathlib import Path
linhas = [loads(linha) for linha in Path("/tmp/gude-f94-provas/log/checkpoints.jsonl").read_text().splitlines()]
assert len(linhas) == 57, len(linhas)
assert len({(r["id"], r["bandeira"]) for r in linhas}) == 57
assert sum(r["fallback"] for r in linhas) == 1
assert all(r["passos"] == 300 and r["workers"] == ["c", "d"] for r in linhas)
print("56/56 checkpoints, fallback 1/1, 300 passos por caso com e sem Worker")
PY
