// Os braços: cada um é a v2.97 com trocas de texto pontuais, feitas só em memória.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
export const BASE='d0b95eca2013a2d4d6f1e82e060cbc415dc1d96b';
export function trocar(s,de,para,vezes=1){assert.equal(s.split(de).length-1,vezes,de);return s.replaceAll(de,()=>para)}
const SOMBRA1='if (esc === 1) ctx.drawImage(sc.canvas, x + sc.x0, y + sc.y0, sc.w, sc.h);\n    else ctx.drawImage(sc.canvas, x + sc.x0 * esc, y + sc.y0 * esc, sc.w * esc, sc.h * esc);';
const BRILHO='if (b.skin === 5) {   // (o brilho';
const ATLAS='      ctx.drawImage(atlas.canvas, (f %';
// ABLAÇÃO (mudam a imagem de propósito)
const semSombra=s=>trocar(s,SOMBRA1,'');
const semBrilho=s=>trocar(s,BRILHO,'if (false) {   // (o brilho');
const semAtlas=s=>trocar(s,ATLAS,'      if (false) ctx.drawImage(atlas.canvas, (f %');
// T = o "tudo" da W164: sem sombras, brilho, atlas, quedas, mortes, chegadas e voando
function semPintura(s){
  for(const nome of ['Quedas','Mortes','Chegadas','Voando']){
    const a=s.match(new RegExp('function desenhar'+nome+'[^\\n]+?\\{'))[0];
    s=trocar(s,a,a+' return;');
  }
  const voo='if (b.voo) { voando.push([b, x, y]); continue; }';
  s=trocar(s,voo,voo+' continue;');
  return trocar(s,'d.direto ? null : atlasDasBolinhas(d, z * cresce)','null');
}
export const DESENHO={
  V:s=>s,V2:s=>s,
  S:semSombra,B:semBrilho,K:semAtlas,
  SBK:s=>semAtlas(semBrilho(semSombra(s))),
  T:semPintura,
};
// PROTÓTIPOS: arquivos inteiros de um commit (P:<ref> em REFS)
export const REFS={};
export function braco(lado,nome,texto){
  if(REFS[lado]) return execFileSync('git',['show',REFS[lado]+':'+nome],{maxBuffer:1<<26}).toString();
  assert(DESENHO[lado],lado);
  return nome==='desenho.js'?DESENHO[lado](texto):texto;
}
