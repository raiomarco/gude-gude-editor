import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {writeFileSync} from 'node:fs';
import {B,t,defs,ler} from './comum.mjs';
const sha=x=>createHash('sha256').update(x).digest('hex');
const mods=await Promise.all(['base','pr','codificar'].map(async id=>{
  writeFileSync(t+'/tmp/'+id+'.mjs',ler(id,'codigo').replaceAll('from "./','from "../'+id+'/')+'\nexport {casca,cascasDosBlocos,paresQueSeEncostam};');
  return import(t+'/tmp/'+id+'.mjs');
}));
let seed=108;
const rnd=n=>(seed=(Math.imul(seed,1664525)+1013904223)>>>0)%n;
for(let i=0;i<132;i++){
  const blocos=[B.blocoNovo('comeco_reto',1,-7200,0,0)];
  const tipos=['reta','curva','funil3d','roleta','salao','canhao','bifurcacao','reta','bumper','caixa','turbo_solto'];
  for(let j=0,n=5+rnd(23);j<n;j++){
    const tipo=i%2&&j%4===0?'ligacao':tipos[rnd(tipos.length)];
    const b=B.blocoNovo(tipo,j+2,1500*(j%6)-4000+rnd(400),1400*Math.floor(j/6)-3000+rnd(600),rnd(360)-180);
    if(tipo==='ligacao')Object.assign(b.params,{fim_x:rnd(2401)-900,fim_y:rnd(1600)-800,fim_giro:rnd(360)-180});
    if(j===0)B.encaixar(b,'entrada',0,B.conexoesDoBloco(blocos[0]).saida);
    blocos.push(b);
  }
  blocos.push(B.blocoNovo('final',blocos.length+1,7000,0,0));
  defs['gerada'+i]={nome:'Pista '+i,tema:'classico',jogo:i%4<2?'2.9':'2.95',blocos};
}
const quantas=[0,0];let codigos=0,bytes=0,cascas=0,pares=0;
function capturar(f){try{return {valor:f()}}catch(e){return {erro:e.message,tipo:e.name}}}
for(const [nome,def] of Object.entries(defs)){
  const ligacao=def.blocos.some(b=>b.tipo==='ligacao');
  const blocos=B.emSequencia(def.blocos)?B.encadear(def.blocos):def.blocos;
  const h=mods.map(m=>m.cascasDosBlocos(blocos));
  assert.deepEqual(h[1],h[0],nome);assert.deepEqual(h[2],h[0],nome);
  const ps=mods.map((m,i)=>m.paresQueSeEncostam(h[i]));
  assert.deepEqual(ps[2],ps[0],nome);assert.deepEqual(ps[1],ps[0],nome);
  cascas+=h[0].length;pares+=ps[0].length;
  for(const modo of ['auto','formato9']){
    const c=mods.map(m=>capturar(()=>m.codificar(def,'Bancada',modo==='auto'?{}:{so:modo})));
    assert.deepEqual(c[2],c[0],nome);assert.deepEqual(c[1],c[0],nome);
    if(c[0].erro){console.log(JSON.stringify({nome,modo,...c[0]}));continue}
    const cod=c.map(q=>Buffer.from(q.valor));
    const lidos=mods.map((m,i)=>Buffer.from(JSON.stringify(m.decodificar(c[i].valor))));
    for(const i of [1,2]) {assert(cod[i].equals(cod[0]));assert(lidos[i].equals(lidos[0]))}
    if(modo==='auto')quantas[+ligacao]++;
    codigos++;bytes+=cod[0].length;
    console.log(JSON.stringify({nome,modo,ligacao,bytes:cod[0].length,codigo:sha(cod[0]),leitura:sha(lidos[0])}));
  }
}
for(let i=0;i<4000;i++){
  const pts=Array.from({length:32+rnd(160)},(_,j)=>[rnd(8000)-4000,i%2?rnd(8000)-4000:j%2?0:rnd(500)*1e-11]);
  assert.deepEqual(mods[0].casca(pts),mods[2].casca(pts));
}
assert(quantas[0]>=50&&quantas[1]>=50);
console.log(JSON.stringify({semLigacao:quantas[0],comLigacao:quantas[1],codigos,bytes,cascas,pares,nuvens:4000}));
