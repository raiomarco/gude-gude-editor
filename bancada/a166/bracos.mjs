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
// PROTÓTIPOS EM MEMÓRIA, um por hipótese (só o que passar vira commit em v297/bolinhas-iguais)
// congelar: cópia 1:1 num ImageBitmap (síncrona); parado: cópia 1:1 num canvas que nunca mais é escrito
const CONGELAR=`
const congelar = (c) => { const o = new OffscreenCanvas(c.width, c.height); o.getContext("2d").drawImage(c, 0, 0); return o.transferToImageBitmap(); };
let brilhoCongelado = null, corDoCongelado = null;
const brilhoParado = () => { if (corDoCongelado !== corDoBrilhoDeSub) { corDoCongelado = corDoBrilhoDeSub; brilhoCongelado = congelar(brilhoDeSub); } return brilhoCongelado; };
`;
const importaCor=s=>trocar(s,'import { adesivoDaSkin, adesivosDeImagem, brilhoDeSub, luzDaBolinha } from "./bolinhas.js";','import { adesivoDaSkin, adesivosDeImagem, brilhoDeSub, corDoBrilhoDeSub, luzDaBolinha } from "./bolinhas.js";'+CONGELAR);
const DESENHAR_BRILHO='      ctx.drawImage(brilhoDeSub, x - r, y - r, r * 2, r * 2);';
const bmpSombra=s=>trocar(s,'d.sombraDeContato = { canvas: sc,','d.sombraDeContato = { canvas: congelar(sc),');
const bmpAtlas=s=>trocar(s,'d.atlas = { chave, canvas: c,','d.atlas = { chave, canvas: congelar(c),');
const bmpBrilho=s=>trocar(s,DESENHAR_BRILHO,'      ctx.drawImage(brilhoParado(), x - r, y - r, r * 2, r * 2);');
DESENHO.BMP=s=>bmpBrilho(bmpAtlas(bmpSombra(importaCor(s))));
// ALFA: só escreve globalAlpha quando muda
DESENHO.ALFA=s=>trocar(trocar(trocar(s,'    ctx.globalAlpha = volta;\n    let a = 0;','    if (alfaAtual !== volta) ctx.globalAlpha = alfaAtual = volta;\n    let a = 0;'),
  '  for (const [b, x0, y0, esc, hq] of vivas) {','  let alfaAtual = ctx.globalAlpha;\n  for (const [b, x0, y0, esc, hq] of vivas) {'),
  '      ctx.globalAlpha = pulso * volta;\n'+DESENHAR_BRILHO+'\n      ctx.globalAlpha = 1;','      if (alfaAtual !== pulso * volta) ctx.globalAlpha = alfaAtual = pulso * volta;\n'+DESENHAR_BRILHO);
// BMPS: como BMP, mas o bitmap mora na memória comum (canvas willReadFrequently), não na placa
DESENHO.BMPS=s=>trocar(DESENHO.BMP(s),'o.getContext("2d").drawImage(c, 0, 0)','o.getContext("2d", { willReadFrequently: true }).drawImage(c, 0, 0)');
// ENXUTO: ALFA + o laço sem listas novas nem consultas repetidas (mesmas contas, na mesma ordem)
DESENHO.ENXUTO=s=>{
  s=DESENHO.ALFA(s);
  s=trocar(s,'  for (const [bs, x, y, e0] of vivas) {\n    const esc = e0 * cresce;\n    if (d.voltando.has(bs.id)) continue;','  const temVolta = d.voltando.size > 0, sombra = sc.canvas, sX = sc.x0, sY = sc.y0, sW = sc.w, sH = sc.h;\n  for (let i = 0; i < vivas.length; i++) {\n    const viva = vivas[i], x = viva[1], y = viva[2], esc = viva[3] * cresce;\n    if (temVolta && d.voltando.has(viva[0].id)) continue;');
  s=trocar(s,SOMBRA1,'if (esc === 1) ctx.drawImage(sombra, x + sX, y + sY, sW, sH);\n    else ctx.drawImage(sombra, x + sX * esc, y + sY * esc, sW * esc, sH * esc);');
  s=trocar(s,'  for (const [b, x0, y0, esc, hq] of vivas) {\n    if (portas.length','  const NADA_ALTO = [0, 0], motor = v.giro === "motor";\n  for (let i = 0; i < vivas.length; i++) {\n    const viva = vivas[i], b = viva[0], x0 = viva[1], y0 = viva[2], esc = viva[3], hq = viva[4];\n    if (portas.length');
  s=trocar(s,'const [qx, qy] = hq ? alto(hq) : [0, 0];\n    const x = x0 + bx * esc + qx','const q = hq ? alto(hq) : NADA_ALTO, qx = q[0], qy = q[1];\n    const x = x0 + bx * esc + qx');
  s=trocar(s,'    if (d.voltando.has(b.id)) { volta','    if (temVolta && d.voltando.has(b.id)) { volta');
  return trocar(s,'    let a = 0;\n    if (v.giro === "motor") {','    let a = 0;\n    if (motor) {');
};
DESENHO.TUDO=s=>bmpBrilho(bmpAtlas(bmpSombra(importaCor(DESENHO.ENXUTO(s)))));
// DUAS: todos os brilhos antes de todas as cópias do atlas (muda a ordem de pintura: só vale se a imagem não mudar)
DESENHO.DUAS=s=>trocar(trocar(s,'  for (const [b, x0, y0, esc, hq] of vivas) {',`  for (const [b, x0, y0, esc, hq] of vivas) {
    if (b.skin !== 5 || d.voltando.has(b.id) || (portas.length && entrandoNoCanhao(x0, y0))) continue;
    const [qx, qy] = hq ? alto(hq) : [0, 0], x = x0 + bx * esc + qx, y = y0 + by * esc + qy, r = RAIO * esc * cresce * RAIO_DO_BRILHO;
    ctx.globalAlpha = pulso; ctx.drawImage(brilhoDeSub, x - r, y - r, r * 2, r * 2);
  }
  for (const [b, x0, y0, esc, hq] of vivas) {`),BRILHO,'if (b.skin === 5 && volta < 1) {   // (o brilho');
// PROTÓTIPOS: arquivos inteiros de um commit (P:<ref> em REFS)
export const REFS={};
export function braco(lado,nome,texto){
  if(REFS[lado]) return execFileSync('git',['show',REFS[lado]+':'+nome],{maxBuffer:1<<26}).toString();
  assert(DESENHO[lado],lado);
  if(nome==='bolinhas.js'&&['BMP','BMPS','TUDO'].includes(lado)) return trocar(texto,'let corDoBrilhoDeSub = null;','export let corDoBrilhoDeSub = null;');
  return nome==='desenho.js'?DESENHO[lado](texto):texto;
}
