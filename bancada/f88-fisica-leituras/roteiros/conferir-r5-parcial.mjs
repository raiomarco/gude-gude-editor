import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { basename } from 'node:path';
const [sha, ...arquivos] = process.argv.slice(2);
for (const arquivo of arquivos) {
  const [,,raster,dpr] = basename(arquivo).match(/^(r5)-(rtx|b)-(\d).jsonl$/);
  const linhas = readFileSync(arquivo, 'utf8').trim().split('\n').filter(Boolean).map(JSON.parse);
  const meta = linhas.find(t=>t.tipo==='perfil');
  if (!meta) continue;
  const modo = raster==='rtx' ? 'enabled' : 'disabled_software';
  assert(meta.base.startsWith('a174470') && meta.dpr===Number(dpr));
  assert(meta.canvas===modo && meta.raster===modo && (meta.memory ?? meta.memoryMax ?? meta.limite)==='4294967296');
  const tomadas = linhas.filter(t=>t.tipo==='prova' || t.tipo==='erro');
  const contagem = new Map();
  for (const t of tomadas) {
    assert(t.tipo==='prova' && t.sha.startsWith(sha) && t.controle, t.erro ?? t.caso);
    assert(!t.rgba.length && !t.estados.length && t.quadrosB.length===t.quadros, t.caso);
    for (const [i, hash] of t.quadrosB.entries()) {
      const originais = new Set(t.controles.map(q=>q[i]));
      if (originais.size>1) assert(i===0 && t.controles.length>=5, t.caso);
      assert(originais.has(hash), t.caso);
    }
    const atual = contagem.get(t.worker) ?? {casos:0, quadros:0};
    contagem.set(t.worker, {casos:atual.casos+1, quadros:atual.quadros+t.quadros});
  }
  console.log(JSON.stringify({raster,dpr:Number(dpr),casos:tomadas.length,porWorker:Object.fromEntries(contagem)}));
}
