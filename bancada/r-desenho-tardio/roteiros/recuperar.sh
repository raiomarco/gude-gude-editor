#!/bin/bash
# Somente para recuperar os bytes de um hash de referência já registrado.
set -eu
t=/tmp/gude-rdt
v=$t/visual
mkdir -p "$v/bytes"
cp "$v/f/"{camera.mjs,chromium.sh,captura.mjs,cortes.mjs,instrumentar-f85.mjs,pagina-f85.mjs,provar.mjs} "$v/bytes/"
sed 's@\$t/f/\$programa.mjs@$t/bytes/$programa.mjs@' "$v/r/perfil.sh" > "$v/r/bytes.sh"
cat > "$v/bytes/comparar-imagem.mjs" <<'JS'
import {conferir} from './captura.mjs';
export async function compararImagem({tomar,emitir}){
  const fita=await tomar('base');
  for(const {hash} of fita)conferir(hash,true);
  emitir({tipo:'recuperacao',hashes:fita.map(q=>q.hash)});
}
JS
export ALVOS=b1 TAMANHOS=1280x720 VISUAL=3d
bash "$v/r/bytes.sh" "$v" f73 rtx 2 2 0 tudo-caro-normal > "$t/recuperacao.jsonl"
