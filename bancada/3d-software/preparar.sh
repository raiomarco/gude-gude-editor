#!/usr/bin/bash
set -euo pipefail
: "${F34_TEMP:?Informe um diretório temporário novo para a F37}"
aqui=$(cd "$(dirname "$0")" && pwd)
mkdir -p "$F34_TEMP/bancada/pc-fraco" "$F34_TEMP/versoes"
for f in executar.sh chromium.sh rodar.mjs; do
  git show "4a8b7bd:bancada/pc-fraco/$f" > "$F34_TEMP/bancada/pc-fraco/$f"
done
git show 96ccda2:bancada/janela/f31/partes.mjs > "$F34_TEMP/bancada/pc-fraco/partes.mjs"
git -C "$F34_TEMP" apply "$aqui/medicao.patch"
chmod +x "$F34_TEMP/bancada/pc-fraco/"*.sh
for entrada in original:96ccda2 candidata:96ccda2 control:96ccda2 felps:0741412 felps-patch:0741412; do
  id=${entrada%:*}
  ref=${entrada#*:}
  mkdir -p "$F34_TEMP/versoes/$id"
  git archive "$ref" | tar -x -C "$F34_TEMP/versoes/$id"
done
for id in candidata felps-patch; do
  git -C "$F34_TEMP/versoes/$id" apply "$aqui/prototipo.patch"
done
cp -a "$F34_TEMP/versoes/original/bancada/"{pistas-teste,queda} "$F34_TEMP/bancada/"
python3 - "$F34_TEMP" <<'PY'
import json
import sys
from pathlib import Path

pasta = Path(sys.argv[1])
casos = [f"{tipo}/{pista}/{n}/3d" for pista in ("cima1", "cima4")
         for n in (200, 1000) for tipo in ("nativo", "queda")]
for nome, filtro, ids in (
    ("perfil.json", casos, ("control",)),
    ("comparar-queda.json", [c for c in casos if c.startswith("queda/")], ("candidata", "control")),
    ("comparar-a-restante.json", [c for c in casos if c.startswith("queda/cima4/")], ("candidata", "control")),
):
    (pasta / nome).write_text(json.dumps([{"id": i, "casos": filtro} for i in ids]))
PY
