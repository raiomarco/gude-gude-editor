#!/usr/bin/bash
set -euo pipefail
pasta=$(cd "$(dirname "$0")" && pwd)/f81
saida="$pasta/evidencias"
sha=${1:?Informe o SHA}
status=0
origem="$saida/f73-b-w0.jsonl"
retomar="$saida/retomar-f73-b-w0.jsonl"
validas="$saida/f73-b-w0-validas.jsonl"

node --input-type=module - "$origem" "$validas" "$retomar" <<'JS'
import {readFileSync, writeFileSync} from "node:fs";
const [origem, validas, retomar] = process.argv.slice(2);
const linhas = readFileSync(origem, "utf8").split("\n").filter(Boolean);
const dados = [];
for (const [i, linha] of linhas.entries()) {
  try { dados.push(JSON.parse(linha)); }
  catch (e) { if (i !== linhas.length - 1) throw e; }
}
const aceitos = dados.filter(r => r.tipo === "revalidacao");
writeFileSync(validas, [ ...dados.map(q => JSON.stringify(q)), "" ].join("\n"));
writeFileSync(retomar, [ ...aceitos.map(q => JSON.stringify({ ...q, tipo: "tomada" })), "" ].join("\n"));
JS
mv "$validas" "$origem"
if (( $(wc -l < "$retomar") < 40 )); then
  export F73_REFERENCIA="$pasta/ref-b.jsonl" F73_PROVA_PISO_OCUPADO=1
  export F73_TAMANHOS=1280x720,320x239,585x464,911x697,1920x1080 F73_DPRS=1,2
  export F73_SEM_WORKER=candidata R5B_CONCORRENCIA=2 R5B_RETOMAR="$retomar"
  export F73_CPUS=20-27 F73_SCOPE="$R5B_UNIDADE-f73-continuacao"
  export F73_CHROMIUM="$HOME/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome"
  printf 'Retomada da F73 em software às %s\n' "$(date -Is)"
  taskset -c 20-27 xvfb-run -a -s '-screen 0 2800x1800x24 -nolisten tcp' \
    taskset -c 28 node "$pasta/3d/medir-paralelo.mjs" prova b "$sha" >> "$origem" || status=1
fi

for perfil in a b; do
  arquivo="$saida/adiar-editor-$perfil.jsonl"
  if [[ -f $arquivo ]] && jq -es 'map(select(.tipo=="imagem")) | length == 8' "$arquivo" >/dev/null; then
    continue
  fi
  printf 'Editor %s às %s\n' "$perfil" "$(date -Is)"
  F82_SAIDA="adiar-editor-$perfil" \
    bash "$pasta/rodar-f81.sh" editor-f82 "$sha" "$perfil" '^1280x720-dpr[12]-w[01]-[29]$' || status=1
done
exit "$status"
