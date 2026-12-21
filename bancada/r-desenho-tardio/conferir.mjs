import {readFileSync,writeFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import assert from 'node:assert/strict';
const dados=new URL('./dados/',import.meta.url);
const ler=f=>readFileSync(new URL(f,dados),'utf8').trim().split('\n');
const json=f=>gunzipSync(readFileSync(new URL(f+'.gz',dados))).toString().trim().split('\n').map(JSON.parse);
const tabela=['raster\tdpr\tms\tworker\tmodo\tpista\tbase\tcandidata\taberturas\tquadros_sequencia\tvariantes_AA\texclusivos'];
let total=0, exclusivos=0;
for(const p of ['rtx','software'])for(const d of [1,2])for(const c of [2,9])for(const w of [0,1])for(const m of ['simples','3d']){
 const rows=json('imagem/'+[p,d,c,'w'+w,m].join('-')+'.jsonl');
 const env=rows[0];
 assert.equal(env.tipo,'ambiente');
 assert.match(env.renderer,p==='rtx'?/NVIDIA.*RTX/:/SwiftShader/);
 assert.equal(env.canvas,p==='rtx'?'enabled':'disabled_software');
 assert.equal(env.raster,env.canvas);
 assert.equal(env.base,w?'8ddccb2c8d921075a8fc0dfe9dfff0fcaf4a9df3':'d0b95eca2013a2d4d6f1e82e060cbc415dc1d96b');
 for(const k of ['b1','b2','b3','b4'])assert.equal(env.arvores[k],w?'32da46baddf62aa34fc6372dad93e461aab969d2':'157c918d170e306565c47f17f196a99db83bc7e2');
 assert(!rows.some(r=>r.tipo==='erro'));
 for(const pista of ['cima4','tudo-caro']){
  const get=t=>rows.filter(r=>r.caso?.pista===pista&&r.tipo===t);
  const a=get('controle'), b=get('amostra'), fitas=get('fita'), provas=get('prova');
  assert(a.length>=2);assert.equal(b.length,4);assert.equal(provas.length,4);
  assert.equal(fitas.length,a.length+b.length);
  for(const f of fitas){
   assert.equal(f.caso.dpr,d);assert.equal(f.caso.visual,m);assert.equal(f.worker,!!w);assert.equal(f.custo,c);
   assert.deepEqual(f.abertura,fitas[0].abertura);
   for(const campo of ['cameras','passos','poses','assinaturas'])assert.deepEqual(f[campo],fitas[0][campo].slice(0,f.porteira?3:11));
  }
  const conjuntos=Array.from({length:12},(_,i)=>new Set(a.map(r=>r.hashes[i]).filter(Boolean)));
  const variantes=conjuntos.filter(s=>s.size>1).length;
  if(variantes)assert(a.length>=5);
  const lotes=get('lote');
  assert.equal(lotes.length,Number(b.some(r=>r.ausentes.length>0)));
  const lote=lotes[0];
  if(lote){
   assert.equal(lote.quantidade,300);
   assert.equal(a.length,lote.primeira+299);
  }
  for(const [j,r] of a.entries()){
   assert.equal(r.tomada,j+1);
   const curta=lote?.porteira && r.tomada>=lote.primeira;
   assert.equal(r.hashes.length,curta?4:12);
   assert.equal(r.estadoSHA256,curta?lote.estadoPrefixo:a[0].estadoSHA256);
   for(const h of r.hashes)assert.match(h,/^[a-f0-9]{64}$/);
  }
  let erros=0;
  for(const r of b){
   assert.equal(r.estadoSHA256,a[0].estadoSHA256);
   assert.equal(r.quadrosB.length,12);
   for(const h of r.quadrosB)assert.match(h,/^[a-f0-9]{64}$/);
   if(r.ausentes.length)assert(a.length>=302);
   const faltam=r.quadrosB.flatMap((h,i)=>conjuntos[i].has(h)?[]:[i]);
   assert.deepEqual(faltam,provas.find(q=>q.nome===r.nome).rgba);
   erros+=faltam.length;
  }
  tabela.push([p,d,c,w,m,pista,a.length,b.length,b.length,b.length*11,variantes,erros].join('\t'));
  total+=b.length*12;exclusivos+=erros;
 }
}
const fisica=['referencia\tNode_iguais\tpagina_A_B_iguais\tpagina_B_igual_Node\tassinaturas_iguais_Node'];
const A=json('pagina-a.jsonl'),B=json('pagina-b.jsonl');
assert.deepEqual(A,B);assert.equal(B.length,8);
let casos=0,mesmos=0,assinaturas=0;
for(const {arq,saida,falhas} of B){
 const log=ler('fisica/'+arq+'.log');
 const n=Object.keys(saida.casos).length;
 assert.equal(log.filter(x=>x.startsWith('IGUAL')).length,n);
 const pg=ler('pagina-b.log').filter(x=>x.startsWith(arq+' '));
 assert.equal(pg.length,n);
 const iguais=pg.filter(x=>x.includes(' IGUAL ')).length;
 assert.equal(n-iguais,falhas);
 const finais=pg.filter(x=>/assinatura (\w+) \(ref \1\)/.test(x)).length;
 fisica.push([arq,n,n,iguais,finais].join('\t'));
 casos+=n;mesmos+=iguais;assinaturas+=finais;
}
assert.equal(casos,57);
assert.deepEqual(ler('pagina-a.log'),ler('pagina-b.log'));
assert.equal(ler('fisica/desvio-d0b95ec.json.log').filter(x=>x.startsWith('IGUAL')).length,2);
for(const [nome,t] of Object.entries({imagem:tabela,fisica}))writeFileSync(new URL(nome+'.tsv',dados),t.join('\n')+'\n');
console.log({total,exclusivos,casos,mesmos,assinaturas});
assert.equal(total,3072);
if(exclusivos)process.exitCode=1;
