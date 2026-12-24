// Tempo PRÓPRIO por thread e por evento, em ms por quadro, no trecho estável do rastro.  uso: node ler-rastro.mjs <rastro.json.gz> [linhas=14]
// parede = relógio; cpu = relógio da thread (tdur), que não conta o tempo parado pela máquina.
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
const ev=JSON.parse(gunzipSync(readFileSync(process.argv[2]))), nl=+(process.argv[3]||14);
const nomes=new Map(), procs=new Map();
for(const e of ev) if(e.ph==='M'){ if(e.name==='thread_name')nomes.set(e.pid+'/'+e.tid,e.args.name); if(e.name==='process_name')procs.set(e.pid,e.args.name) }
const raf=ev.filter(e=>e.name==='FireAnimationFrame'&&e.ph==='X').sort((a,b)=>a.ts-b.ts);
const ate=raf.at(-1).ts, de=ate-5e6, quadros=raf.filter(e=>e.ts>=de).length;
console.log('quadros no trecho de 5 s:',quadros,'=',(5000/quadros).toFixed(2),'ms por quadro');
const th=new Map();
for(const e of ev) if(e.ph==='X'&&e.ts>=de&&e.ts<ate){const k=e.pid+'/'+e.tid;(th.get(k)||th.set(k,[]).get(k)).push(e)}
const saida=[];
for(const [k,l] of th){
  l.sort((a,b)=>a.ts-b.ts||b.dur-a.dur);
  const pilha=[], soma=new Map(); let topo=0,topoCpu=0;
  for(const e of l){
    e.filhos=0;e.filhosCpu=0;
    while(pilha.length&&pilha.at(-1).ts+pilha.at(-1).dur<=e.ts)pilha.pop();
    const pai=pilha.at(-1); if(pai){pai.filhos+=e.dur;pai.filhosCpu+=e.tdur||0}else{topo+=e.dur;topoCpu+=e.tdur||0}
    pilha.push(e);
  }
  for(const e of l){const s=soma.get(e.name)||soma.set(e.name,[0,0,0]).get(e.name);s[0]+=e.dur-e.filhos;s[1]+=(e.tdur||0)-e.filhosCpu;s[2]++}
  saida.push([topo,topoCpu,k,soma]);
}
const f=x=>(x/1000/quadros).toFixed(2).padStart(7);
for(const [t,c,k,soma] of saida.sort((a,b)=>b[0]-a[0]).slice(0,6)){
  console.log(`\n${procs.get(+k.split('/')[0])} · ${nomes.get(k)}: parede ${f(t)} cpu ${f(c)}`);
  for(const [n,s] of [...soma].sort((a,b)=>b[1][0]-a[1][0]).slice(0,nl)) if(s[0]/1000/quadros>.03) console.log(f(s[0]),f(s[1]),(s[2]/quadros).toFixed(1).padStart(7),n);
}
