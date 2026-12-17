import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const ids=['A','A2','8','8-2'];
const parcial=process.argv.includes('--parcial');
const dados=tipo=>readFileSync(new URL('../dados/'+tipo+'.jsonl',import.meta.url),'utf8').trim().split('\n').map(JSON.parse);
const media=v=>v.reduce((a,b)=>a+b,0)/v.length;
function mediana(v) {
  const a=v.toSorted((x,y)=>x-y);
  return (a[Math.floor((a.length-1)/2)]+a[Math.floor(a.length/2)])/2;
}
const delta=(x,y)=>100*(x-y)/y;
const estados=new Map();
function igual(chave,valor) {
  if(!estados.has(chave)) estados.set(chave,valor);
  assert.deepEqual(valor,estados.get(chave),chave);
}
console.log('perfil pista medida n A A2 base 8 8-2 delta8% delta8-2% AA% lotes8maisLentos lotes8-2maisLentos medianaAA% medianaDelta8-2% loadMin loadMax MHz'.split(' ').join('\t'));
for(const tipo of ['passo','repetir','criar']) {
  if(parcial && tipo!=='passo') continue;
  const linhas=dados(tipo), passo=tipo!=='criar';
  for(const x of linhas.filter(x=>x.renderer)) {
    assert.match(x.renderer,x.perfil==='rtx'?/NVIDIA.*4090/:/SwiftShader/);
    assert.equal(x.canvas,x.perfil==='rtx'?'enabled':'disabled_software');
    assert.equal(x.raster,x.canvas);
    assert.equal(x.limite,'4294967296');
    assert.equal(x.cpus,'8-15');
    igual('refs',x.refs);
    igual('versao',x.versao);
  }
  const validas=linhas.filter(x=>x.valida);
  assert.equal(new Set(validas.map(x=>x.chave)).size,validas.length);
  if(!parcial) assert.equal(validas.length,tipo==='repetir'?60:passo?120:160);
  for(const perfil of ['rtx','swiftshader']) for(const nome of tipo==='repetir'?['tudo-caro']:['cima4','tudo-caro']) {
    const grupo=validas.filter(x=>x.perfil===perfil && x.nome===nome);
    if(parcial && !grupo.length) continue;
    const pares=[],cpu=[],tempos=Object.fromEntries(ids.map(id=>[id,[]]));
    const ler=x=>{
      assert(x.leituras.length>=2);
      for(const t of x.leituras) {
        assert(t.load1<10 && t.MHz.length===8 && t.MHz.every(m=>m>0));
        cpu.push(t);
      }
    };
    if(passo) {
      if(!parcial) {
        assert.equal(grupo.length,30);
        const ordens=Object.groupBy(grupo,x=>x.blocos.map(b=>b.id).filter(id=>id!=='A2').join(' '));
        assert.equal(Object.keys(ordens).length,6);
        assert(Object.values(ordens).every(v=>v.length===5));
        assert.equal(new Set(grupo.map(x=>x.blocos.map(b=>b.id).join(' '))).size,24);
      }
      for(const [i,x] of grupo.entries()) {
        assert(!x.aquecimento && x.lote>5);
        assert.equal(x.chave,[perfil,nome,i+1].join('/'));
        assert.deepEqual(x.blocos.map(b=>b.id).sort(),[...ids].sort());
        const p={};
        for(const b of x.blocos) {
          ler(b);
          assert(b.passo===60*x.lote && b.ms>0 && b.vivas>0);
          igual(nome+'/'+b.passo,[b.assinatura,b.vivas]);
          tempos[b.id].push(b.ms);
          p[b.id]=b.ms;
        }
        pares.push(p);
      }
    } else {
      assert.equal(grupo.length,40);
      for(let par=1;par<=10;par++) {
        const p={};
        for(const id of ids) {
          const x=grupo.find(t=>t.chave===[perfil,nome,par,id].join('/'));
          ler(x);
          igual(nome+'/meta',x.meta);
          assert.equal(x.amostras.length,id.startsWith('A')?1:3);
          for(const a of x.amostras) {
            igual(nome+'/inicio',a.assinatura);
            igual(nome+'/grade/'+id,a.grade);
            assert(a.ms>0);
            tempos[id].push(a.ms);
          }
          p[id]=mediana(x.amostras.map(a=>a.ms));
        }
        pares.push(p);
      }
    }
    const agregar=passo?media:mediana;
    const [a,a2,b,c]=ids.map(id=>agregar(tempos[id]));
    const base=agregar([...tempos.A,...tempos.A2]);
    const m=p=>(p.A+p.A2)/2;
    const aa=p=>100*Math.abs(p.A-p.A2)/m(p);
    const lentos=id=>pares.filter(p=>p[id]>m(p)).length;
    const load=cpu.map(t=>t.load1);
    console.log([perfil,nome,tipo,pares.length,...[a,a2,base,b,c,delta(b,base),delta(c,base),100*Math.abs(a-a2)/((a+a2)/2)].map(x=>x.toFixed(3)),
      lentos('8'),lentos('8-2'),mediana(pares.map(aa)).toFixed(3),mediana(pares.map(p=>delta(p['8-2'],m(p)))).toFixed(3),
      Math.min(...load),Math.max(...load),Math.round(mediana(cpu.flatMap(t=>t.MHz)))].join('\t'));
  }
}
