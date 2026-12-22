// Consolida trios completos; valores positivos significam candidata mais rápida.
import { readFileSync } from 'node:fs';
import { existsSync } from 'node:fs';
import path from 'node:path';
const [bloco,...arquivos]=process.argv.slice(2);
if(!['m139','pr31','pr33','pr34','pr35','f142'].includes(bloco)||!arquivos.length) throw Error('Uso: node resumir.mjs <m139|pr31|pr33|pr34|pr35|f142> <arquivo.jsonl>...');
const manifesto=new URL('./pr33/bateria-contaminados/manifesto.json',import.meta.url);
const registro=bloco==='pr33'&&existsSync(manifesto)?JSON.parse(readFileSync(manifesto,'utf8')):null;
const contaminados=new Set(registro?.arquivos || []), horasContaminadas=new Set((registro?.horasTomadas || []).map(Date.parse));
const dados=arquivos.filter(f=>!contaminados.has(path.basename(f))).flatMap(f=>readFileSync(f,'utf8').split(/\r?\n/).filter(Boolean).map(JSON.parse)).filter(r=>!(bloco==='pr33'&&r.pista==='cima4'&&r.blocos===1&&r.encaixe===true&&horasContaminadas.has(Date.parse(r.hora))));
const mapa=new Map();
function porTrio(caso,trio){ const chave=JSON.stringify([caso,trio]); if(!mapa.has(chave))mapa.set(chave,{caso,trio,cpu:[]}); return mapa.get(chave); }
function incluir(caso,trio,lado,valor,cpu){ if(typeof valor!=='number'||!Number.isFinite(valor))return; const v=porTrio(caso,trio); v[lado==='A2'||lado==="A'"?'Ap':lado]=valor; if(Number.isFinite(cpu))v.cpu.push(cpu); }
if(bloco==='m139') {
 for(const r of dados.filter(x=>x.tipo==='trio-ganho')) for(const [nome,cand] of [['curta',r.B],['longa',r.C]]) {
  const caso=`preparo=${r.empilharPreparo?'sim':'nao'}|${r.motor}|${r.pista}|${r.acao}|${nome}`; incluir(caso,r.trio,'A',r.A); incluir(caso,r.trio,'B',cand); incluir(caso,r.trio,'Ap',r.Ap);
  porTrio(caso,r.trio).cpu.push(...dados.filter(x=>x.tipo==='tomada-ganho'&&Boolean(x.empilharPreparo)===Boolean(r.empilharPreparo)&&x.motor===r.motor&&x.pista===r.pista&&x.trio===r.trio).map(x=>x.cpuTotalPct).filter(Number.isFinite));
 }
} else if(bloco==='pr31') {
 for(const r of dados.filter(x=>x.id&&x.resultado)) for(const [op,v] of Object.entries(r.resultado)) incluir(`${r.id}|${op}`,r.trio,r.lado,v,r.cpuTotalPct);
} else if(bloco==='pr33') {
 for(const r of dados.filter(x=>x.tipo==='tomada')) for(const [op,v] of [['imaPara',r.msIma],['quadro',r.msQuadro]]) incluir(`${r.pista}|${r.blocos}|${r.encaixe?'com':'sem'}|${op}`,r.trio,r.lado,v,r.cpuTotalPct);
} else if(bloco==='pr34') {
 for(const r of dados.filter(x=>x.tipo==='tomada')) incluir(`${r.pista}|${r.operacao}`,r.trio,r.lado,r.ms,r.cpuTotalPct);
} else if(bloco==='pr35') {
 for(const r of dados.filter(x=>x.tipo==='tomada')) for(const [caso,v] of Object.entries(r.res)) incluir(caso,r.trio,r.tomada,v,r.cpuTotalPct);
} else {
 const grupos=new Map();
 for(const r of dados.filter(x=>x.caso&&x.partes)) { const chave=JSON.stringify([r.caso,r.raster,r.vista,r.trio]); if(!grupos.has(chave))grupos.set(chave,{}); grupos.get(chave)[r.lado]=r; }
 for(const [chave,g] of grupos) {
  if(!g.A||!g.B||!g.A2){console.error(`F142 trio incompleto omitido: ${chave}`);continue}
  if(![g.A,g.B,g.A2].every(r=>typeof r.comEncontros==='boolean')){console.error(`F142 sem comEncontros; trio omitido: ${chave}`);continue}
  if(new Set([g.A.comEncontros,g.B.comEncontros,g.A2.comEncontros]).size!==1){console.error(`F142 estados comEncontros diferentes; trio omitido: ${chave}`);continue}
  const [caso,raster,vista,trio]=JSON.parse(chave);
  for(const op of Object.keys(g.A.partes)) for(const lado of ['A','B','A2']) incluir(`${caso}|${raster}|${vista}|encontros=${g.A.comEncontros}|${op}`,trio,lado,g[lado].partes[op]?.media,g[lado].cpuTotalPct);
 }
}
const casos=new Map(); let incompletos=0;
for(const r of mapa.values()) {
 if(!['A','B','Ap'].every(k=>Number.isFinite(r[k]))){incompletos++;continue}
 const M=(r.A+r.Ap)/2; if(M<=0){incompletos++;continue}
 r.ganho=100*(M-r.B)/M; r.ruido=100*Math.abs(r.A-r.Ap)/M;
 if(!casos.has(r.caso))casos.set(r.caso,[]); casos.get(r.caso).push(r);
}
const med=a=>{a=[...a].sort((x,y)=>x-y); let i=Math.floor(a.length/2); return a.length%2?a[i]:(a[i-1]+a[i])/2};
const fmt=n=>Number.isFinite(n)?n.toFixed(2):'-';
console.log(['caso','A_med_ms','B_med_ms','A_linha_med_ms','ganho_med_%','ganho_min_%','ganho_max_%','favor','ruido_med_%','cpu_total_min_%','cpu_total_max_%','classificacao'].join('\t'));
for(const [caso,rs] of casos){
 const g=rs.map(r=>r.ganho), ruido=med(rs.map(r=>r.ruido)), ganho=med(g), cpu=rs.flatMap(r=>r.cpu);
 const classificacao=ganho>ruido?'mais rápido':ganho < -ruido?'mais lento':'no ruído';
 console.log([caso,fmt(med(rs.map(r=>r.A))),fmt(med(rs.map(r=>r.B))),fmt(med(rs.map(r=>r.Ap))),fmt(ganho),fmt(Math.min(...g)),fmt(Math.max(...g)),`${g.filter(x=>x>0).length}/${g.length}`,fmt(ruido),fmt(cpu.length?Math.min(...cpu):NaN),fmt(cpu.length?Math.max(...cpu):NaN),classificacao].join('\t'));
}
if(incompletos)console.error(`${incompletos} trios incompletos ou com referência nula foram omitidos.`);
