// Execução reproduzível de perfis; preparação em árvore descartável.
import fs from 'node:fs';
import { spawnSync } from 'node:child_process';
const [base, instrumentado, mpstat] = process.argv.slice(2);
if (!base || !instrumentado || !mpstat) throw Error('Informe base, cópia instrumentada e mpstat');
const destino = new URL('./', import.meta.url).pathname;
let src = fs.readFileSync(`${base}/fisica.js`, 'utf8');
function trocar(a,b) { if (!src.includes(a)) throw Error(`Marcador ausente: ${a}`); src=src.replace(a,b); }
trocar('export function passo(sim) {', `const perfilF39 = {preparo:0, forcas:0, rapier:0, auxiliares:0, elementos:0, eventos:0, passos:0};
process.on('exit', () => console.error('FASES_F39 '+JSON.stringify(perfilF39)));
export function passo(sim) { let tf39 = performance.now();`);
trocar('  // (02/12) A roleta pode virar a direção aqui.', `  perfilF39.preparo += performance.now()-tf39; tf39=performance.now();
  // (02/12) A roleta pode virar a direção aqui.`);
trocar('  mundo.physicsPipeline.step(mundo.gravity,', `  perfilF39.forcas += performance.now()-tf39; tf39=performance.now();
  mundo.physicsPipeline.step(mundo.gravity,`);
trocar('  sim.passos++;\n  sim.tempo += PASSO;', `  perfilF39.rapier += performance.now()-tf39; tf39=performance.now();
  sim.passos++;\n  sim.tempo += PASSO;`);
trocar('  const l = pista.limites, bs = sim.bolinhas, pos =', `  perfilF39.auxiliares += performance.now()-tf39; tf39=performance.now();
  const l = pista.limites, bs = sim.bolinhas, pos =`);
trocar('  if (CHOQUE_NO_AR.ligado && sim.canhoes.length > 1) choquesNoAr(sim);', `  perfilF39.elementos += performance.now()-tf39; tf39=performance.now();
  if (CHOQUE_NO_AR.ligado && sim.canhoes.length > 1) choquesNoAr(sim);`);
trocar('\n}\n// PORTAL (02/12', `\n  perfilF39.eventos += performance.now()-tf39; perfilF39.passos++;\n}\n// PORTAL (02/12`);
fs.writeFileSync(`${instrumentado}/fisica.js`, src);
function medicao() {
  let amostras=[];
  for(let tentativa=0;tentativa<6;tentativa++) {
    const m=spawnSync(mpstat,['-P','14,15','1','1'],{encoding:'utf8',env:{...process.env,LC_ALL:'C'}});
    if(m.status!==0) throw Error(m.stderr);
    const valores=m.stdout.split('\n').filter(x=>/^Average:\s+(14|15)\s/.test(x)).map(x=>{let p=x.trim().split(/\s+/); return {cpu:+p[1], ocupado:100-Number(p.at(-1))};});
    if(valores.length!==2) throw Error(m.stdout);
    amostras.push(valores); if(valores.every(x=>x.ocupado<=30)) return {amostras,ruidosa:false};
    if(tentativa<5) spawnSync('sleep',['30']);
  }
  return {amostras,ruidosa:true};
}
for(const pista of ['cima4','cima3','funis']) for(const tipo of ['cpu','fases']) {
  const ruido=medicao(); const alvo=tipo==='cpu'?base:instrumentado;
  const args=tipo==='cpu'?['--cpu-prof',`--cpu-prof-dir=${destino}perfis`,`--cpu-prof-name=${pista}.cpuprofile`]:[];
  args.push(`${base}/bancada/bench.mjs`,alvo,pista,'1000','20');
  const result=spawnSync(process.execPath,args,{encoding:'utf8',maxBuffer:10*1024*1024});
  fs.appendFileSync(`${destino}perfis.jsonl`,JSON.stringify({pista,tipo,...ruido,status:result.status,stdout:result.stdout,stderr:result.stderr})+'\n');
  if(result.status!==0) throw Error(result.stderr);
}
