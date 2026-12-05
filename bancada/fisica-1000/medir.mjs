// Sequência intercalada A/A/B/C, com uma amostra gravada por processo.
import fs from 'node:fs';
import {spawnSync} from 'node:child_process';
const [base,trig,paredes,mpstat,cpuArg='14',segundos='10']=process.argv.slice(2);
if(!base||!trig||!paredes||!mpstat) throw Error('Informe base, trig, paredes e mpstat');
const cpu=Number(cpuArg), cpus=cpu===14?'14,15':`14,15,${cpu}`, arvores={A:base,AA:base,B:trig,C:paredes};
const arquivo=new URL('./tomadas.jsonl',import.meta.url).pathname;
function amostrar() {
  let amostras=[];
  for(let tentativa=0;tentativa<6;tentativa++) {
    const m=spawnSync(mpstat,['-P',cpus,'1','1'],{encoding:'utf8',env:{...process.env,LC_ALL:'C'}});
    if(m.status!==0) throw Error(m.stderr);
    const valores=m.stdout.split('\n').filter(x=>/^Average:\s+\d+\s/.test(x)).map(x=>{let p=x.trim().split(/\s+/);return {cpu:+p[1],ocupado:100-Number(p.at(-1))};});
    if(valores.length!==(cpu===14?2:3)) throw Error(m.stdout);
    amostras.push(valores);if(valores.every(x=>x.ocupado<=30)) return {amostras,ruidosa:false};
    if(tentativa<5) spawnSync('sleep',['30']);
  } return {amostras,ruidosa:true};
}
for(const pista of ['cima4','cima3','funis']) for(let rodada=0;rodada<5;rodada++) {
  const ordem=['A','AA','B','C']; ordem.push(...ordem.splice(0,rodada%4));
  for(const variante of ordem) {
    const ruido=amostrar();
    const r=spawnSync(process.execPath,[`${base}/bancada/bench.mjs`,arvores[variante],pista,'1000',segundos],{encoding:'utf8',maxBuffer:10*1024*1024});
    const linha={pista,rodada:rodada+1,variante,cpu,...ruido,status:r.status,stderr:r.stderr};
    if(r.status===0) linha.resultado=JSON.parse(r.stdout);
    fs.appendFileSync(arquivo,JSON.stringify(linha)+'\n');
    if(r.status!==0) throw Error(r.stderr);
  }
}
