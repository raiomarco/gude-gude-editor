// Repetir a base pura em trios, com a mesma barreira por quadro da tomada A/A/B.
import {createHash} from "node:crypto";
import {conferir, novaCena, finalizarTrio} from "./captura.mjs";
import assert from "node:assert/strict";

export async function compararImagem({tomar, emitir, prefixo}) {
  const {estado, fim, total, inicial, intervalo, salvar, cadencia} = JSON.parse(process.env.R8_TRIOS);
  const digest = q => createHash("sha256").update(JSON.stringify(q.map(x=>x.estado))).digest("hex");
  assert(total >= 3 && total%3===0);
  let ancora;
  for (let i=0;i<total;i+=3) {
    novaCena();
    const lote=await Promise.all(Array.from({length:3},()=>i>0&&prefixo?prefixo(fim):tomar("base")));
    finalizarTrio();
    for (const [j,q] of lote.entries()) {
      if(!ancora) {
        assert.equal(q.length,inicial.length);
        assert.equal(digest(q),estado);
        ancora=q;
        emitir({tipo:"ancora",total,intervalo,cadencia,fim,estado,prefixo:digest(q.slice(0,fim+1))});
      }
      assert.equal(q.length,i>0&&prefixo?fim+1:inicial.length);
      assert.deepEqual(q.map(x=>x.estado),ancora.slice(0,q.length).map(x=>x.estado));
      for(const [k,x] of q.entries()) conferir(x.hash,x.hash!==inicial[k] || salvar.includes(x.hash));
      emitir({tipo:"controle",tomada:i+j+1,parcial:q.length<inicial.length,estadoSHA256:digest(q),hashes:q.map(x=>x.hash)});
    }
  }
}
