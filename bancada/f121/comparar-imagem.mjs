// Trio com duas bases e a candidata e a barreira por quadro da R8c.
// Controles adicionais usam trios de páginas novas da base intacta.
import {readFileSync} from "node:fs";
import { createHash } from "node:crypto";
import { loadavg } from "node:os";
import assert from "node:assert/strict";
import { conferir, novaCena, finalizarTrio } from "./captura.mjs";
const digest = fita => createHash("sha256").update(JSON.stringify(fita.map(q => q.estado))).digest("hex");
export async function compararImagem({tomar, nomes, emitir, campo}) {
  const r5=process.env.F121_GRUPO==="r5";
  const lote = async (ids, inicial, porteira=false) => {
    while (loadavg()[0]>60) await new Promise(ok=>setTimeout(ok,15000));
    novaCena(ids.length, inicial);
    const fitas = await Promise.all(ids.map(id => tomar(id,porteira)));
    finalizarTrio();
    for (const fita of fitas) {
      assert(fita.length);
      assert.deepEqual(fita.map(q => q.estado), fitas[0].map(q => q.estado), "Estado ou câmera");
      for (const [i, {hash}] of fita.entries()) {
        assert.match(hash, /^[a-f0-9]{64}$/);
        conferir(hash, inicial ? hash !== inicial[i] : fitas.some(f => f[i].hash !== hash));
      }
    }
    return fitas;
  };
  assert.deepEqual(nomes,["direita"]);
  // Uma interrupção em controles da R5 não descarta a candidata nem as
  // tomadas concluídas. O resumo inclui a câmera efetiva de cada quadro.
  if(r5 && process.env.R8_RETOMAR){
    const linhas=readFileSync(process.env.R8_RETOMAR,"utf8").trim().split("\n").map(JSON.parse).filter(x=>x.caso===campo);
    const am=linhas.find(x=>x.tipo==="amostra");
    if(am){
      const cc=linhas.filter(x=>x.tipo==="controle");
      const {primeira,quantidade}=linhas.find(x=>x.tipo==="lote");
      assert.equal(quantidade,300);
      const total=primeira-1+quantidade;
      assert.equal((total-cc.length)%3,0);
      while(cc.length<total){
        const trio=await lote(["base","base","base"],cc[0].hashes);
        for(const fita of trio){
          assert.equal(digest(fita),am.estadoSHA256);
          const registro={tipo:"controle",tomada:cc.length+1,estadoSHA256:digest(fita),hashes:fita.map(x=>x.hash)};
          emitir(registro); cc.push(registro);
        }
      }
      const rgba=am.quadrosB.flatMap((h,i)=>cc.some(c=>c.hashes[i]===h)?[]:[i]);
      emitir({tipo:"prova",nome:am.nome,estadoSHA256:am.estadoSHA256,quadros:am.quadrosB.length,controles:cc.length,rgba});
      return;
    }
  }
  const [base,segunda,b] = await lote(["base","base",...nomes]);
  const inicial = base.map(q => q.hash);
  const alvos=[b];
  assert.deepEqual(segunda.map(q=>q.estado),base.map(q=>q.estado));
  const vistos = inicial.map(() => new Set());
  let controles = 0;
  function registrar(fita) {
    assert.equal(digest(fita), digest(base.slice(0,fita.length)));
    const hashes = fita.map(q => q.hash);
    hashes.forEach((h,i) => vistos[i].add(h));
    emitir({tipo:"controle", tomada:++controles, estadoSHA256:digest(fita), hashes});
  }
  registrar(base);
  registrar(segunda);
  const trio = async (porteira=false) => (await lote(["base","base","base"], inicial, porteira)).forEach(registrar);
  if (vistos.some(s => s.size > 1)) await trio();
  const faltam = fita => fita.flatMap(({hash}, i) => vistos[i].has(hash) ? [] : [i]);
  for (const [k, fita] of alvos.entries()) {
    emitir({tipo:"amostra", nome:nomes[k], estadoSHA256:digest(fita), quadrosB:fita.map(q=>q.hash), ausentes:faltam(fita)});
  }
  if (alvos.some(fita => faltam(fita).length)) {
    const porteira = !r5 && alvos.flatMap(faltam).every(i=>i<=3);
    emitir({tipo:"lote", porteira, estadoPrefixo:digest(base.slice(0,4)), paginas:3, quantidade:r5?300:0, primeira:controles+1});
    if(r5)for (let i=0;i<100;i++) await trio(porteira);
  }
  for (const [k, fita] of alvos.entries()) {
    emitir({tipo:"prova", nome:nomes[k], estadoSHA256:digest(fita), quadros:fita.length, controles, rgba:faltam(fita)});
  }
}
