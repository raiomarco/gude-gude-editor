import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const [tipo,arquivo,trioArg,...opcoes]=process.argv.slice(2), trio=Number(trioArg), ensaio=opcoes.includes('--ensaio');
const rs=readFileSync(arquivo,'utf8').split(/\r?\n/).filter(Boolean).map(JSON.parse);
assert(rs.length>0,'Unidade vazia');
for(const r of rs){assert(r.hora && Number.isFinite(r.cpuTotalPct) && Number.isFinite(r.vmmemWSLNucleos),'Metadados ausentes');if(!ensaio)assert(r.cpuTotalPct<=20 && r.vmmemWSLNucleos<=1,'Carga acima do limite');}
const tom=rs.filter(r=>tipo==='m139'?r.tipo==='tomada-ganho':tipo==='pr31'?r.id:tipo==='f142'?r.caso:r.tipo==='tomada');
assert.equal(tom.length,tipo==='m139'?4:3,'Quantidade de tomadas');
if(!ensaio)assert(tom.every(r=>typeof r.pwshAlheioObservado==='boolean' && (r.pwshAlheioDurante===true||r.pwshAlheioDurante===null) && r.pwshAlheioMetodo==='amostragem_100ms' && Number.isFinite(r.pwshAlheioMaiorLacunaMs)),'Monitoramento de pwsh ausente');
assert(tom.every(r=>r.trio===trio),'Número do trio');
const lados=tom.map(r=>tipo==='pr35'?r.tomada:r.lado).map(x=>x==='A2'||x==='Ap'?"A'":x);
const ordem=tipo==='m139'?(trio%2?['A','B','C',"A'"]:["A'",'C','B','A']):(trio%2?['A','B',"A'"]:["A'",'B','A']);
assert.deepEqual(lados,ordem,'Ordem de tomadas');
if(tipo==='m139'){
 assert.equal(rs.filter(r=>r.tipo==='trio-ganho').length,4);
 const preparo=opcoes.find(x=>x.startsWith('--preparo='));
 if(preparo)assert(rs.every(r=>r.empilharPreparo===(preparo==='--preparo=1')),'empilharPreparo divergente');
}
if(tipo==='pr33')assert.equal(rs.filter(r=>r.prova==='ganho').length,1);
if(tipo==='pr35')assert.equal(rs.filter(r=>r.tipo==='ganho-trio').length,24);
if(tipo==='pr34')assert.equal(new Set(tom.map(r=>r.hash)).size,1,'Código gerado divergente');
if(tipo==='f142')assert(tom.every(r=>typeof r.comEncontros==='boolean' && Number.isFinite(r.partes?.total?.media)),'Resultado F142 incompleto');
