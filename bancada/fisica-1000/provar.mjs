// Provas completas, uma por vez; usa referências históricas do antecessor d2f2987.
import fs from 'node:fs';
import {spawnSync} from 'node:child_process';
const [base,...versoes]=process.argv.slice(2); if(!base||!versoes.length) throw Error('Informe base e versões');
const dir=new URL('./',import.meta.url).pathname;
versoes.push('/tmp/gude-f39-instrumentado');
let falhas = 0;
for(const versao of versoes) for(const sufixo of ['', '-extra','-estresse','-queda']) {
 const referencia=`${base}/bancada/referencia-d2f2987${sufixo}.json`;
 const r=spawnSync(process.execPath,[`${base}/bancada/conferir.mjs`,'comparar',versao,referencia],{encoding:'utf8',maxBuffer:20*1024*1024});
 fs.appendFileSync(`${dir}provas.jsonl`,JSON.stringify({versao,referencia,status:r.status,stdout:r.stdout,stderr:r.stderr})+'\n');
 if(r.status!==0) { falhas++; console.error(`Falha ${versao} ${sufixo}`); }
}

if (falhas) process.exitCode = 1;
