import {readFileSync,readdirSync,appendFileSync} from 'node:fs';
import {definicaoDaPista} from '../../.gude-a203/prova/bancada/pista.mjs';
import * as B from '../../.gude-a203/pura/blocos.js';
export const carga=()=>Number(readFileSync('/proc/loadavg','utf8').split(' ')[0]);
export const salvar=(nome,dados)=>appendFileSync('bancada/a203/dados/'+nome+'.jsonl',JSON.stringify(dados)+'\n');
export const def=id=>structuredClone(definicaoDaPista(B,id));
export const montar=id=>B.montarPista(def(id),{quantas:1000}).pista;
export function ponto(p){
  const {entrada:e}=p.blocos.find(b=>B.BLOCOS[b.tipo].final);
  return [e.p[0]-100*Math.cos(e.t),e.p[1]-100*Math.sin(e.t)];
}
export function acervo(){
  const pasta='.gude-a203/prova/bancada/';
  const nomes=new Set(Object.keys(B.PISTAS_OFICIAIS));
  for(const sub of ['pistas-estresse','pistas-teste'])
    for(const f of readdirSync(pasta+sub))if(f.endsWith('.json'))nomes.add(f.slice(0,-5));
  for(const f of readdirSync(pasta))if(f.startsWith('referencia-4c7ba5b'))
    for(const c of Object.values(JSON.parse(readFileSync(pasta+f)).casos))if(c.pista)nomes.add(c.pista);
  return [...nomes];
}
