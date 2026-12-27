import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const ler=f=>readFileSync(new URL('dados/'+f,import.meta.url),'utf8');
const json=f=>ler(f+'.jsonl').trim().split('\n').map(JSON.parse);
const med=v=>{const t=v.toSorted((a,b)=>a-b);return (t[Math.floor(t.length/2)]+t[Math.floor((t.length-1)/2)])/2};
const agrupar=(v,k)=>Object.groupBy(v,x=>x[k]);
const lugares=json('lugares'),pistas=agrupar(lugares,'id');
assert.equal(Object.keys(pistas).length,38);assert.equal(lugares.length,1059);
for(const p of lugares)assert(p.contagens.length===4&&p.pt.every(Number.isFinite));
for(const tipo of ['parede','roleta','funil','bumper','caixa','porta','barreira','final','borda'])assert(lugares.some(p=>p.tipo===tipo));
for(const [id,pts] of Object.entries(pistas))if(id!=='poligono-grande')assert.equal(pts.filter(p=>p.tipo==='sorteio').length,24);
console.log('Pistas, pontos, comparações, lugares',Object.keys(pistas).length-1,lugares.length,lugares.length*4,lugares.flatMap(p=>p.contagens).reduce((a,b)=>a+b,0));
console.log('Com coordenada negativa',lugares.filter(r=>r.pt.some(c=>c<0)).length);
console.log(Object.fromEntries(Object.entries(agrupar(lugares,'tipo')).map(([k,v])=>[k,v.length])));
assert.equal(ler('fisica.txt').match(/^IGUAL/gm).length,13);
assert.equal(ler('fisica.txt').match(/ACUSOU \(OK\)/g).length,4);
assert.equal(ler('referencias.txt').match(/^IGUAL/gm).length,64);
assert.equal(json('controles').filter(x=>x.acusou).length,5);
assert.equal(json('limite').length,7);
for(const {lado,valida,n,depois,fluxo} of json('limite')){
  assert.equal(depois.n,lado==='limite'&&n===197?199:n+4);
  if(!valida)continue;
  assert.equal(fluxo.testar,depois.n);
  if(depois.n===201){
    assert.equal(fluxo.letras,0);assert.equal(fluxo.apagou.n,199);
    assert.equal(fluxo.desfez,199);assert.equal(fluxo.recuperada.reabriu,199);
  }else assert.equal(fluxo.reabriu,depois.n);
}
assert.equal(json('erros').length,4);
for(const {resultados} of json('erros'))assert.notDeepEqual(...resultados);
const {pura,limite}=agrupar(json('pares'),'lado');
assert.equal(limite.length,68);assert.equal(pura.length,68);
console.log('Colagens > 200 na base',pura.filter(x=>x.n>200).length);
for(const [i,r] of limite.entries()){
  const a=pura[i];
  assert.equal(r.ordem,a.ordem);assert.equal(r.vagas,a.vagas);assert(r.n<=200);
  if(a.n<=200)assert.deepEqual(r.novos,a.novos);
}
for(const nome of ['imagem','imagem-rtx']){
assert.equal(json(nome).length,12);
for(const r of json(nome)){
  assert.equal(r.a.length,3);
  assert.deepEqual(r.a,r.a2);assert.deepEqual(r.a,r.b);
}
}
for(const modo of ['node','chromium']){
  const dados=json(modo);
  assert.equal(dados.length,112);assert(dados.every(r=>r.max<12&&r.lugares===500));
  console.log(modo,'carga',Math.min(...dados.flatMap(r=>[r.load1,r.fim])),Math.max(...dados.map(r=>r.max)));
  for(const [id,amostras] of Object.entries(agrupar(dados,'id'))){
    const tempos=lado=>med(amostras.filter(r=>r.lado===lado).map(r=>r.ms));
    const a=tempos('pura'),b=tempos('checkpoint');
    const blocos=Object.values(agrupar(amostras,'bloco'));assert.equal(blocos.length,7);
    for(const grupo of blocos)assert.deepEqual(grupo.map(r=>r.lado),['pura','checkpoint','checkpoint','pura']);
    const ganhos=blocos.filter(([a,b,c,d])=>a.ms+d.ms>b.ms+c.ms).length;
    console.log(id,a.toFixed(2),b.toFixed(2),(100*(b/a-1)).toFixed(1)+'%',ganhos,'de 7',amostras[0].antes??'');
  }
}
