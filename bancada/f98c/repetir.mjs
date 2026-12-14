// Mesma fita e mesmos estados da matriz. Intercalar até três contextos da base.
import {readFileSync} from 'node:fs';
import {loadavg} from 'node:os';
import assert from 'node:assert/strict';
import {gunzipSync} from 'node:zlib';

export async function repetir({browser,casos,emPagina,provar,emitir,preservar}){
  const serie=process.env.F98C_REPETIR;
  assert.equal(serie,'f73-'+process.env.GUDE_RTX3_PERFIL+'-w'+process.env.F93_WORKER+'-'+process.env.F93_CUSTO);
  const fita=gunzipSync(readFileSync('dados/'+serie+'.jsonl.gz')).toString().trim().split('\n').map(JSON.parse);
  const igual=(a,b)=>a.nome===b.nome && a.w===b.w && a.h===b.h;
  const alvos=fita.filter(d=>d.tipo==='tomada' && d.falta.length);
  assert(alvos.length);
  const tempos=[0,0.1,35.4,0.2,1,0.1,35.4,0,0.1,2];
  const comTempo=!!process.env.F98C_TEMPO;
  const fila=[];
  if(serie==='f73-a-w0-2' && !comTempo && process.env.F98C_RETOMAR){
    const antigas=gunzipSync(readFileSync('dados/parcial/limpa-f73-a-w0-2.jsonl.gz')).toString().trim().split('\n').map(JSON.parse);
    assert.equal(antigas[0].base,fita[0].base);
    for(const d of antigas.filter(d=>d.tipo==='base-extra')){
      emitir({...d,origem:'parcial'});
      fila.push(d);
    }
  }
  const anteriores=fila.splice(0);
  for(let j=0;j<300;j++) for(const d of alvos){
    const caso=casos.find(c=>igual(c,d.caso));
    const ref=fita.find(r=>r.tipo==='referencia' && igual(r.caso,caso));
    assert.deepEqual(ref.caso,caso);
    if(anteriores.some(x=>igual(x.caso,caso) && x.j===j)) continue;
    const limite=Math.max(...d.falta);
    const procurados=d.falta.map(i=>[i,d.candidata[i]]);
    const ms=tempos[j%tempos.length];
    const pausa=comTempo?(limite===0||ms>=35?{A:ms,O:0}:{A:0,O:ms}):undefined;
    fila.push(async()=>{
      const t=await emPagina(browser,'v27',caso,provar,false,{limite,alvos:procurados,pausa,
        alvoAbertura:limite===0?d.candidata[0]:undefined});
      const {cam,efetiva,espera}=t.config.abertura;
      assert.deepEqual(cam,ref.cam);
      assert.deepEqual(efetiva,ref.cam);
      assert.deepEqual(t.cortes,ref.cortes.slice(0,t.cortes.length));
      assert.deepEqual(t.quadros.map(({rgba,...q})=>q),ref.estados.slice(0,t.quadros.length));
      const hashes=[t.abertura,...t.quadros.map(q=>q.rgba)];
      const acertos=d.falta.filter(q=>hashes[q]===d.candidata[q]);
      assert.equal(t.quadros.length,acertos.length?ref.estados.length:limite);
      if(comTempo) assert('A' in espera && (!limite || 'O' in espera));
      preservar(hashes.map((h,i)=>[h,ref.ref[i]]));
      emitir({tipo:'base-extra',serie,caso,j,comTempo,pausa,espera,cam,efetiva,hashes,acertos,carga:loadavg()[0]});
    });
  }
  const rodar=async()=>{
    while(fila.length){
      while(loadavg()[0]>60) await new Promise(ok=>setTimeout(ok,5000));
      const proxima=fila.shift();
      if(proxima) await proxima();
    }
  };
  await Promise.all(Array.from({length:3},rodar));
}
