// Compara a caixa inteira, inclusive blocos ausentes, e o vetor de 8×8.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {mkdtempSync} from 'node:fs';
import {join} from 'node:path';

const raiz=mkdtempSync('/tmp/gude-f112-indices.');
console.error(raiz);
const carregar=async ref=>{
  const dir=join(raiz,ref);
  execFileSync('mkdir',[dir]);
  const arquivos=execFileSync('git',['archive',ref],{maxBuffer:40e6});
  execFileSync('tar',['-xC',dir],{input:arquivos});
  return dir;
};
const oito=await carregar('53dfe01'), nova=await carregar('77b641cd'), bancada=await carregar('39535c1');
const B=await import(oito+'/blocos.js');
const F=await import(oito+'/fisica.js'), G=await import(nova+'/fisica.js');
const R=(await import(oito+'/rapier2d-compat-0.14.0.es.js')).default;
await R.init();
const {montarPistaDaBancada}=await import(bancada+'/bancada/pista.mjs');
for(const nome of ['cima4','tudo-caro','diagonal','longa','esparsa']) {
  const pista=montarPistaDaBancada(B,nome==='esparsa'?'cima1':nome);
  if(nome==='esparsa') {
    const z=pista.zonas[0];
    pista.zonas.push({...z,poligono:z.poligono.map(([x,y])=>[x-500000,y+500000])});
  }
  const a=F.criarMundo(R,pista), b=G.criarMundo(R,pista);
  try {
    const x=a.celulas,y=b.celulas;
    for(const k of ['nx','ny','x1','y1','dx','dy','colunas','vazio']) assert.equal(x[k],y[k]);
    assert.equal(x.blocos.size,y.blocos.size);
    assert.deepEqual(x.valores,y.valores);
    const tamanho=x.colunas*Math.ceil((x.ny+x.dy)/8);
    const mapa=y.blocos instanceof Map;
    if(nome==='esparsa') assert(mapa);
    if(['cima4','tudo-caro'].includes(nome)) assert(!mapa);
    let consultas=0;
    for(let k=0;k<tamanho;k++) {
      assert.equal(x.blocos.get(k),y.blocos.get(k));
      consultas++;
    }
    console.log(JSON.stringify({nome,consultas,blocos:y.blocos.size,mapa,bytesIndice:mapa?null:tamanho*4,
      bytesValores:y.valores.byteLength,bytesGradeOriginal:y.nx*y.ny*5}));
  } finally { F.liberar(a); G.liberar(b); }
}
