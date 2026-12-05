#!/usr/bin/bash
set -euo pipefail
: "${F34_TEMP:?Informe um diretório temporário novo para a F38}"
aqui=$(cd "$(dirname "$0")" && pwd)
"$aqui/../preparar.sh"
sed -i 's/gude-f37-/gude-f38-/g' "$F34_TEMP/bancada/pc-fraco/"{chromium.sh,rodar.mjs}
sed -i "s/alvo === 'original' ? 'original' : par.id/alvo === 'original' ? (par.base || 'original') : par.id/" \
  "$F34_TEMP/bancada/pc-fraco/rodar.mjs"
sed -i 's/alvos.map(alvo => alvo.id)/alvos.flatMap(alvo => alvo.base ? [alvo.base, alvo.id] : [alvo.id])/' \
  "$F34_TEMP/bancada/pc-fraco/rodar.mjs"

for entrada in felps:v27-controle felps:v27-descarte felps:v27-sombra felps:v27-mascara \
    original:opt-descarte original:opt-sombra original:opt-mascara \
    felps-patch:f37-so-descarte felps-patch:f37-so-recorte; do
  base=${entrada%:*}
  alvo=${entrada#*:}
  cp -a "$F34_TEMP/versoes/$base" "$F34_TEMP/versoes/$alvo"
  if [[ "$alvo" != v27-controle ]]; then
    git -C "$F34_TEMP/versoes/$alvo" apply "$aqui/patches/$alvo.patch"
  fi
done

python3 - "$F34_TEMP" <<'PY'
import json
import sys
from pathlib import Path

pasta = Path(sys.argv[1])
for base, prefixo, controle in (("original", "opt", "control"), ("felps", "v27", "v27-controle")):
    ids = [controle, *(f"{prefixo}-{alvo}" for alvo in ("descarte", "sombra", "mascara"))]
    if base == "original":
        ids.append("candidata")  # Recorte parcial da F37, para calibrar a mesma série.
    casos = ["queda/cima4/1000/3d"]
    alvos = [dict(base=base, id=id_, casos=casos) for id_ in ids]
    (pasta / f"pares-{prefixo}.json").write_text(json.dumps(alvos))
PY
