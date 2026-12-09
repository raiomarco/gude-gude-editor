import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { basename } from 'node:path';
for (const arquivo of process.argv.slice(2)) {
  const tomadas = readFileSync(arquivo,'utf8').trim().split('\n').map(JSON.parse).filter(t=>t.tipo==='tomada');
  for (const rodadas of Object.values(Object.groupBy(tomadas, t=>`${t.caso.nome}:${t.par}`))) {
    const [{caso, par}] = rodadas;
    const cameras = new Map();
    let coincidencias = 0, divergencias = 0;
    for (const rod of rodadas) for (const q of rod.quadros) {
      if (!q.cam) continue;
      const zoom = .49 + .21 * Math.sin(q.passo * (1000 / 60 / 470 + 1 / 29));
      assert(Math.abs(q.cam.zoom - zoom) <= Number.EPSILON);
      const primeira = cameras.get(q.passo);
      if (!primeira) cameras.set(q.passo,q.cam);
      else if (Object.keys(primeira).every(k=>primeira[k]===q.cam[k])) coincidencias++;
      else divergencias++;
    }
    console.log(JSON.stringify({arquivo:basename(arquivo),caso:caso.nome,par,tomadas:rodadas.length,passos:cameras.size,coincidencias,divergencias}));
  }
}
