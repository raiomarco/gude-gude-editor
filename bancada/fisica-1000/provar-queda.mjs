// Medição instrumentada de queda com a referência de estados completos.
import fs from 'node:fs';
import {spawnSync} from 'node:child_process';
const [base,versao]=process.argv.slice(2); if(!base||!versao) throw Error('Informe base e cópia instrumentada');
const referencia=`${base}/bancada/referencia-d2f2987-queda.json`;
const r=spawnSync(process.execPath,[`${base}/bancada/conferir.mjs`,'comparar',versao,referencia],{encoding:'utf8',maxBuffer:20*1024*1024});
fs.appendFileSync(new URL('./provas.jsonl',import.meta.url),JSON.stringify({versao,referencia,status:r.status,stdout:r.stdout,stderr:r.stderr})+'\n');
if(r.status!==0) process.exitCode=1;
