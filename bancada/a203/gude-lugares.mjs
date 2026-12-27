import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {acervo,montar,ponto,salvar} from './gude-comum.mjs';
import {dentroDoPoligono} from '../../.gude-a203/pura/blocos.js';
import {lugaresNoCheckpoint as A} from '../../.gude-a203/pura/fisica.js';
import {lugaresNoCheckpoint as B} from '../../.gude-a203/checkpoint/fisica.js';

let s=123456789;
const sorteio=()=>((s=Math.imul(1664525,s)+1013904223>>>0)/2**32);
const um=lista=>lista[Math.floor(sorteio()*lista.length)];
function noPiso(p){
  for(let n=0;n<2000;n++){
    const q=um(p.pisos),xy=[0,1].map(i=>{
      const v=q.map(t=>t[i]),a=Math.min(...v);
      return a+sorteio()*(Math.max(...v)-a);
    });
    if(dentroDoPoligono(...xy,q))return xy;
  }
  throw Error('sem piso');
}
function conferir(id,p,pontos){
  for(const [tipo,pt] of pontos){
    const contagens=[];
    for(const n of [1,30,500,1000]){
      const a=A(p,pt,n),b=B(p,pt,n);
      assert(igual(a,b),JSON.stringify({id,tipo,pt,n}));
      contagens.push(a.length);
    }
    salvar('lugares',{id,tipo,pt,contagens});
  }
  console.log(id,pontos.length);
}
function igual(a,b){
  return Object.is(a.length,b.length)&&a.every((xy,i)=>xy.every((v,k)=>Object.is(v,b[i][k])));
}
const especial=montar('bumper-e-caixa');
especial.bumpers=[];especial.caixas=[];
especial.obstaculos=[[[1600,-50],[1915,-50],[1915,50],[1600,50]]];
especial.postes=[[2080,0,65]];
const alvos=[[1920,0],[2147,0],[2270,15],[2250,-50]];
const fonte=readFileSync('.gude-a203/checkpoint/fisica.js','utf8');
for(const [erro,de,para] of [
  ['sem folga do polígono','({ poligono })), RAIO + 3','({ poligono })), 0'],
  ['sem redondos','em(gradeDosRedondos, x, y)','[]'],
  ['sem vizinhas','let a = i - 1; a <= i + 1; a++','let a = i; a <= i; a++'],
  ['ordem inversa','return lugares;','return lugares.reverse();'],
  ['deslocamento','lugares.push([x, y])','lugares.push([x + 1e-9, y])']
]){
  assert(fonte.includes(de));
  const f=new URL('../../.gude-a203/checkpoint/gude-mutante.js',import.meta.url);
  writeFileSync(f,fonte.replace(de,para));
  const {lugaresNoCheckpoint:M}=await import(f+'?'+encodeURIComponent(erro));
  const pt=alvos.find(q=>!igual(A(especial,q,500),M(especial,q,500)));
  assert(pt,erro);
  salvar('controles',{erro,pt,acusou:true});
}
conferir('poligono-grande',especial,alvos.map(pt=>['borda',pt]));
for(const id of acervo()){
  const p=montar(id),pts=Array.from({length:24},()=>['sorteio',noPiso(p)]);
  if(p.chegada)pts.push(['final',ponto(p)],['linha',[(p.chegada[0]+p.chegada[2])/2,(p.chegada[1]+p.chegada[3])/2]]);
  const [x,y,X,Y]=um(p.paredes);
  pts.push(['parede',[(x+X)/2,(y+Y)/2]]);
  for(const [tipo,lista] of Object.entries({roleta:p.rotores,funil:p.funis,bumper:p.bumpers,caixa:p.caixas,porta:p.portas,barreira:p.barreiras})){
    if(!lista?.length)continue;
    const b=um(lista),[x,y]=b.centro??[(b.a[0]+b.b[0])/2,(b.a[1]+b.b[1])/2];
    pts.push([tipo,[x,y]],[tipo,[x+(b.raio??b.buraco??(b.lado||0)/2)+12,y]]);
  }
  conferir(id,p,pts);
}
