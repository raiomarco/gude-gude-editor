set -euo pipefail
t=$1 a=$2
mkdir -p "$t/estresse"
for id in canhoes-198 tudo-caro; do git show 240b7872:bancada/pistas-estresse/$id.json > "$t/estresse/$id.json"; done
cd /tmp/gude-f120-base
node --input-type=module - "$t" <<'JS'
import {readFileSync} from 'node:fs';
import {montarPista,PISTAS_OFICIAIS} from './blocos.js';
for (const id of ["tudo-caro","canhoes-198","cima4"]) {
 const {pista:p}=montarPista(PISTAS_OFICIAIS[id]||JSON.parse(readFileSync(process.argv[2]+'/estresse/'+id+'.json')),{quantas:1000});
 console.log(id,p.caixa,p.pisos.length,p.pisos.flat().length,p.paredes.length,p.obstaculos.length,p.obstaculos.flat().length,p.postes.length);
}
JS
