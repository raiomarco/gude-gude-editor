import {readFileSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const [tipo,arquivo,amostras]=process.argv.slice(2);
const linhas=readFileSync(arquivo,'utf8').split(/\r?\n/).filter(Boolean).map(JSON.parse);
const monitor=readFileSync(amostras,'utf8').split(/\r?\n/).filter(Boolean).map(JSON.parse).map(x=>({...x,t:Date.parse(x.hora)}));
assert(monitor.length>=2 && monitor.every(x=>Number.isFinite(x.t)&&Array.isArray(x.pids)),'Monitoramento insuficiente');
const tomada=r=>tipo==='m139'?r.tipo==='tomada-ganho':tipo==='pr31'?Boolean(r.id):tipo==='f142'?Boolean(r.caso):r.tipo==='tomada';
for(const r of linhas.filter(tomada)) {
 const ini=Date.parse(r.inicioMedida),fim=Date.parse(r.fimMedida);
 assert(Number.isFinite(ini)&&Number.isFinite(fim)&&fim>=ini,'Intervalo da tomada ausente');
 let anterior=-1; for(let i=0;i<monitor.length;i++){if(monitor[i].t<=ini)anterior=i;else break}
 const trecho=monitor.filter((x,i)=>i===anterior || (x.t>=ini&&x.t<=fim) || (x.t>fim && (i===0||monitor[i-1].t<=fim)));
 assert(trecho.length>=2 && trecho[0].t<=ini && trecho.at(-1).t>=fim,'Monitoramento não cobre a tomada');
 const detectados=[...new Set(trecho.flatMap(x=>x.pids))].sort((a,b)=>a-b);
 const existentesAoIniciar=new Set(monitor[0].pids);
 const maiorLacuna=Math.max(...trecho.slice(1).map((x,i)=>x.t-trecho[i].t));
 r.pwshAlheioObservado=detectados.length>0;
 r.pwshAlheioDurante=detectados.length?true:null;
 r.pwshAlheioPids=detectados;
 r.pwshAlheioNovosNaUnidade=detectados.filter(id=>!existentesAoIniciar.has(id));
 r.pwshAlheioMetodo='amostragem_100ms';
 r.pwshAlheioMaiorLacunaMs=maiorLacuna;
}
writeFileSync(arquivo,linhas.map(x=>JSON.stringify(x)).join('\n')+'\n');
