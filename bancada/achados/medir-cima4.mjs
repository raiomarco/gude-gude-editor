// Investigação reproduzível, sem alterar física ou pista. Saída: JSONL no stdout.
// taskset -c 23 node bancada/achados/medir-cima4.mjs [200] [3600]
import * as B from '../../blocos.js';
import * as F from '../../fisica.js';
import RAPIER from '../../rapier2d-compat-0.14.0.es.js';
import { montarPistaDaBancada, SEMENTE } from '../pista.mjs';
await RAPIER.init();
const n = Number(process.argv[2] || 200), segundos = Number(process.argv[3] || 3600);
const pista = montarPistaDaBancada(B, 'cima4');
const sim = F.criarSimulacao(RAPIER, pista, { quantas: n, semente: SEMENTE });
if (sim.faltaram) throw Error(`Faltaram ${sim.faltaram} vagas`);
const total = pista.caminho.slice(1).reduce((s,p,i) => s + Math.hypot(p[0]-pista.caminho[i][0],p[1]-pista.caminho[i][1]),0);
function bloco(x,y) {
  let best = Infinity, found = null;
  for (const b of pista.blocos) for (let i=1;i<b.caminho.length;i++) {
    const [ax,ay]=b.caminho[i-1], [bx,by]=b.caminho[i], dx=bx-ax,dy=by-ay;
    const t=Math.max(0,Math.min(1,((x-ax)*dx+(y-ay)*dy)/(dx*dx+dy*dy||1)));
    const d=Math.hypot(x-ax-t*dx,y-ay-t*dy);
    if (d<best) {best=d; found=b;}
  }
  return found ? {id:found.id,tipo:found.tipo,distancia_px:+best.toFixed(1)} : null;
}
const arred = x => +x.toFixed(2);
let record = null;
function resumo(b) { return {id:b.id,x:arred(b.x),y:arred(b.y),progresso_px:arred(B.distanciaNoCaminho(pista,[b.x,b.y])),bloco:bloco(b.x,b.y),parada_s:arred(b.parada*F.PASSO),tubo:!!b.tubo,esperando:!!b.tubo?.esperando,voo:!!b.voo}; }
function amostra(s) {
 const vivas=sim.bolinhas.filter(b=>b.viva), vals=vivas.map(b=>({b,d:B.distanciaNoCaminho(pista,[b.x,b.y])})).sort((a,b)=>a.d-b.d);
 const ps=[0,.1,.5,.9,1].map(p=>vals.length?arred(vals[Math.floor((vals.length-1)*p)].d):null);
 const paradas=vivas.filter(b=>b.parada*F.PASSO>=10);
 const grupos={}; for(const b of paradas) {const z=bloco(b.x,b.y); const k=z?`${z.id}:${z.tipo}`:'desconhecido'; grupos[k]=(grupos[k]||0)+1;}
 const lider=vals.length?resumo(vals.at(-1).b):null;
 if(lider && (!record || lider.progresso_px>record.progresso_px)) record={...lider,segundo:s};
 const r={segundo:s,vivas:vivas.length,saidas:sim.sairam.length,quedas:sim.quedas.length,chegadas:sim.chegaram.length,progresso_px:ps,progresso_pct:ps.map(x=>x===null?null:arred(x/total*100)),paradas_10s:paradas.length,paradas_por_bloco:grupos,tubo:vivas.filter(b=>b.tubo).length,tubo_esperando:vivas.filter(b=>b.tubo?.esperando).length,lider,paradas:paradas.map(resumo)};
 console.log(JSON.stringify(r));
}
console.log(JSON.stringify({meta:true,pista:'cima4',n,semente:SEMENTE,segundos,passo:F.PASSO,caminho_px:total,blocos:pista.blocos.length}));
F.largar(sim); amostra(0);
for(let k=1;k<=Math.round(segundos/F.PASSO);k++) { F.passo(sim); if(k%600===0) amostra(k*F.PASSO); }
console.log(JSON.stringify({fim:true,recorde_amostrado:record,assinatura:F.assinatura(sim),quedas:sim.quedas.map(q=>({...q,bloco:bloco(q.x,q.y)})),saidas_sem_queda:sim.sairam.filter(b=>!b.caiu).map(resumo)}));
F.liberar(sim);
