// Gerar variantes em cópias descartáveis de 96ccda2, sem alterar a base.
import fs from 'node:fs';
const [base, grade, paredes] = process.argv.slice(2);
if (!base || !grade || !paredes) throw Error('Informe base, grade e paredes');
const original=fs.readFileSync(`${base}/fisica.js`,'utf8');
function sub(s,a,b) { if(!s.includes(a)) throw Error(`Trecho ausente: ${a}`); return s.replace(a,b); }
let s=sub(original, '  const base = c.blocos.get(Math.floor(iy / LADO_DO_BLOCO) * c.colunas + Math.floor(ix / LADO_DO_BLOCO));', `  const chave = Math.floor(iy / LADO_DO_BLOCO) * c.colunas + Math.floor(ix / LADO_DO_BLOCO);
  let base;
  if (c.ultimaChave === chave) base = c.ultimaBase;
  else { base = c.blocos.get(chave); c.ultimaChave = chave; c.ultimaBase = base; }`);
fs.writeFileSync(`${grade}/fisica.js`,s);
s=sub(original,'    pontasDasParedes: pontasDasParedes(pista.paredes),','    pontasDasParedes: pontasDasParedes(pista.paredes), geometriaDasParedes: geometriaDasParedes(pista.paredes),');
s=sub(s,'gradeDasParedes: p.gradeDasParedes, pontasDasParedes: p.pontasDasParedes, ladoDasParedes: p.ladoDasParedes,','gradeDasParedes: p.gradeDasParedes, pontasDasParedes: p.pontasDasParedes, geometriaDasParedes: p.geometriaDasParedes, ladoDasParedes: p.ladoDasParedes,');
s=sub(s,'let ACHADOS = new Float64Array(4 * 64);', `function geometriaDasParedes(paredes) {
  const a = new Float64Array(paredes.length * 3);
  paredes.forEach(([x1, y1, x2, y2], i) => { const dx = x2 - x1, dy = y2 - y1; a[i * 3] = dx; a[i * 3 + 1] = dy; a[i * 3 + 2] = dx * dx + dy * dy || 1; });
  return a;
}
let ACHADOS = new Float64Array(4 * 64);`);
s=sub(s,'const P = sim.pontasDasParedes, L = sim.ladoDasParedes, alcance = CONTATO + RAMPA.faixa;','const P = sim.pontasDasParedes, G = sim.geometriaDasParedes, L = sim.ladoDasParedes, alcance = CONTATO + RAMPA.faixa;');
s=sub(s,'    const dx = bx - ax, dy = by - ay, n = dx * dx + dy * dy || 1;\n    const lado = L[lista[q]];', '    const j = lista[q] * 3, dx = G[j], dy = G[j + 1], n = G[j + 2];\n    const lado = L[lista[q]];');
fs.writeFileSync(`${paredes}/fisica.js`,s);
