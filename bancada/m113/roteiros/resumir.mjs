import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const parcial = process.argv.includes('--parcial');
const linhas = readFileSync(new URL('../brutos.jsonl',import.meta.url),'utf8').trim().split('\n').map(JSON.parse);
const validas = linhas.filter(x=>x.valida);
const chaves = new Map();
const estados = new Map();
function comparar(chave, valor) {
  if (!estados.has(chave)) estados.set(chave,valor);
  assert.deepEqual(valor,estados.get(chave),chave);
}
const ordenar = vs => vs.toSorted((a,b)=>a-b);
function med(vs) {
  const v=ordenar(vs), meio=v.length/2;
  return (v[Math.floor(meio)] + v[Math.ceil(meio)-1])/2;
}
const p95 = vs => ordenar(vs)[Math.ceil(vs.length*.95)-1];
const perfis = ['rtx','swiftshader'];
function resumir(perfil,pr,nome,op,base,nova,ganho,ruido,cpu) {
  const carga=cpu.map(t=>t.load1);
  const valores=[med(base),med(nova),p95(base),p95(nova),med(ganho),med(ruido)];
  console.log([perfil,pr,nome,op,base.length,nova.length,...valores.map(v=>v.toFixed(3)),
    ganho.filter(v=>v>0).length+'/'+ganho.length,Math.min(...carga),Math.max(...carga),
    Math.round(med(cpu.flatMap(t=>t.MHz)))].join('\t'));
}
for (const x of linhas.filter(x=>x.renderer)) {
  assert.match(x.renderer,x.perfil==='rtx'?/NVIDIA.*4090/:/SwiftShader/);
  assert.equal(x.limite,'4294967296');
  assert.equal(x.cpus,'8-15');
  comparar('refs',x.refs);
}
for (const x of validas) {
  const {chave,nome,par,id,tipo,perfil,meta,amostras,passos,leituras}=x;
  assert.equal(chave,[perfil,tipo,nome,par,id].join('/'));
  assert(!chaves.has(chave),chave);
  chaves.set(chave,x);
  assert(leituras.length>=2 && leituras.every(t=>t.load1<10 && t.MHz.length===8 && t.MHz.every(v=>v>0)));
  const carga = x.uptime.match(/load average: (\d+[,.]\d+)/);
  assert(carga && Number(carga[1].replace(',','.'))<10);
  comparar(nome,meta);
  const editor=tipo==='editor', pequena=nome==='bumper-e-caixa';
  assert.equal(amostras.length,editor || pequena ? 5 : id==='8'||id==='9'?3:1);
  for(const a of amostras) {
    if(editor) {
      assert.equal(a.n,pequena?12:1);
      comparar(nome+'/editor',a.estado);
    } else comparar(nome+'/0',a.assinatura);
  }
  assert.equal(passos.length,editor||pequena||id==='9'?0:7);
  passos.forEach(({assinatura,passo,vivas},i)=>{
    assert.equal(passo,60*(i+1));
    comparar(nome+'/'+passo,[assinatura,vivas]);
  });
}
console.error(validas.length,'válidas,',linhas.filter(x=>x.valida===false).length,'descartadas');
if(!parcial) assert.equal(validas.length,2*7*10*4);
const ops = [
  ['8','criar','ms'], ['8','passo','passo'], ['9','recomecar','ms'],
  ['11','rapida','rapido'], ['11','completa','completo'], ['22','lados','lados'], ['22','completa','completo']
];
console.log('perfil PR pista operacao nA nB medA medB p95A p95B ganho_pct AA_pct positivos load_min load_max MHz_med'.split(' ').join('\t'));
for(const perfil of perfis) for(const [pr,op,k] of ops) {
  const tipo = +pr<10?'motor':'editor';
  for(const nome of ['bumper-e-caixa','cima4','tudo-caro','grande']) {
    if(tipo==='motor' && nome==='grande' || k==='passo' && nome==='bumper-e-caixa') continue;
    const base=[], nova=[], ganho=[], ruido=[], cpu=[];
    for(let par=1;par<=10;par++) {
      const trio=['A',pr,'A2'].map(id=>chaves.get([perfil,tipo,nome,par,id].join('/')));
      if(parcial && trio.some(x=>!x)) continue;
      const [a,b,c]=trio.map(x=>{
        cpu.push(...x.leituras);
        const vs=k==='passo'?x.passos.slice(2).map(y=>y.ms):x.amostras.map(y=>y[k]);
        assert(vs.length && vs.every(y=>Number.isFinite(y) && y>0),x.chave+' '+op);
        (x.id===pr?nova:base).push(...vs);
        return med(vs);
      });
      const ref=(a+c)/2;
      ganho.push(100*(ref-b)/ref);
      ruido.push(100*Math.abs(a-c)/ref);
    }
    if(ganho.length) resumir(perfil,pr,nome,op,base,nova,ganho,ruido,cpu);
  }
}

if(!parcial) {
  const controle = readFileSync(new URL('../passo.jsonl',import.meta.url),'utf8').trim().split('\n').map(JSON.parse);
  for(const x of controle.filter(x=>x.renderer)) {
    const ref = linhas.find(y=>y.renderer && y.perfil===x.perfil);
    for(const campo of ['renderer','canvas','raster','limite','cpus','versao','refs']) assert.deepEqual(x[campo],ref[campo]);
  }
  for(const x of controle.filter(x=>x.blocos)) {
    assert.deepEqual(x.blocos.map(b=>b.id).sort(),['8','A','A2']);
    for(const b of x.blocos) {
      assert.equal(b.passo,x.lote*60);
      comparar(x.nome+'/'+b.passo,[b.assinatura,b.vivas]);
      assert(b.ms>0 && b.vivas>0 && b.leituras.length>=2);
      if(x.valida) {
        assert(x.lote>5 && !x.aquecimento);
        assert(b.leituras.every(t=>t.load1<10 && t.MHz.length===8 && t.MHz.every(v=>v>0)));
        assert(Number(b.uptime.match(/load average: (\d+[,.]\d+)/)[1].replace(',','.'))<10);
      }
    }
  }
  const dados=controle.filter(x=>x.valida);
  assert.equal(dados.length,120);
  assert.equal(new Set(dados.map(x=>x.chave)).size,120);
  console.error(dados.length,'trios válidos,',controle.filter(x=>x.blocos && !x.aquecimento && !x.valida).length,'descartados');
  for(const perfil of perfis) for(const nome of ['cima4','tudo-caro']) {
    const trios=dados.filter(x=>x.perfil===perfil && x.nome===nome);
    assert.equal(trios.length,30);
    const base=[],nova=[],ganho=[],ruido=[],cpu=[];
    const ordens=Object.groupBy(trios,x=>x.blocos.map(b=>b.id).join(' '));
    assert.equal(Object.keys(ordens).length,6);
    assert(Object.values(ordens).every(v=>v.length===5));
    for(const x of trios) {
      const {A,A2,8:B}=Object.fromEntries(x.blocos.map(b=>[b.id,b.ms]));
      const m=(A+A2)/2;
      base.push(A,A2);
      nova.push(B);
      ganho.push(100*(m-B)/m);
      ruido.push(100*Math.abs(A-A2)/m);
      cpu.push(...x.blocos.flatMap(b=>b.leituras));
    }
    resumir(perfil,8,nome,'passo_alternado',base,nova,ganho,ruido,cpu);
    // Custo no trecho inteiro. Todos os lotes têm exatamente 60 passos.
    const [a,b,c]=['A','8','A2'].map(id=>trios.reduce((total,x)=>
      total+x.blocos.find(y=>y.id===id).ms,0)/trios.length);
    const m=(a+c)/2;
    console.error(perfil,nome,'média A, B, A2, base conjunta, custo adicional (%) e A/A (%)',
      ...[a,b,c,m,100*(b-m)/m,100*Math.abs(a-c)/m].map(v=>v.toFixed(3)));
  }
}
