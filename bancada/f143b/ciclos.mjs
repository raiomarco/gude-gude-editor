// F143: checkpoint, Recomeçar, troca de simulação e queda com a grade pela metade.
// Compara a base (v2.97) com a candidata a CADA passo, bit a bit.
// F143b: modo `nunca` (nenhuma fatia; na D, só a confirmação preenche) e a célula embaixo de cada bolinha, a cada passo.
// uso: node ciclos.mjs <ref> <base> <candidata> <pista> <semente> [sorteio|nunca] [passos=420]
import { pathToFileURL } from "node:url";
import path from "node:path";
import { createHash } from "node:crypto";
const [ref, base, cand, nome, sementeArg, modo = "sorteio", passosArg = "420"] = process.argv.slice(2);
const imp = (d, f) => import(pathToFileURL(path.resolve(d, f)).href);
const { montarPistaDaBancada } = await imp(ref, "bancada/pista.mjs");
const { valorDaCelula } = await imp(ref, "bancada/queda/estado.mjs");
const [A, B] = await Promise.all([imp(base, "fisica.js"), imp(cand, "fisica.js")]);
const [BA, BB] = await Promise.all([imp(base, "blocos.js"), imp(cand, "blocos.js")]);
const RA = (await imp(base, "rapier2d-compat-0.14.0.es.js")).default, RB = (await imp(cand, "rapier2d-compat-0.14.0.es.js")).default;
await RA.init(); await RB.init();
let h = Number(sementeArg) * 7919 + 17;
const sorte = () => { h = (h + 0x6d2b79f5) >>> 0; let t = Math.imul(h ^ (h >>> 15), 1 | h); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
if (!["sorteio", "nunca"].includes(modo)) throw new Error("modo: sorteio ou nunca");
const conta = { candidata: path.basename(cand), modo, pista: nome, semente: Number(sementeArg), corridas: 0, passos: 0, passosParcial: 0, voos: 0, tubos: 0, quedasDeBloco: 0, quedasComGradeParcial: 0, recomecosComGradeParcial: 0, celulasConferidas: 0, celulasDeBolinha: 0, celulasDeBolinhaProntas: 0, confirmadas: 0, comparacoes: 0 };

function estado(F, sim) {
  const d = [sim.passos, sim.tempo, sim.quedas.length, sim.chegaram.length, sim.sairam.length, (sim.choques || []).length, (sim.toquesNoPino || []).length, (sim.saltos || []).length];
  for (const b of sim.bolinhas) {
    d.push(b.id, +b.viva, b.x, b.y, b.g, b.ax, b.ay, b.lenta, b.parada, b.naRoleta || 0, b.voo ? b.voo.fim ?? 1 : 0, b.voo?.livre?.h ?? -1, b.tubo ? b.tubo.fim : 0);
    if (b.viva) { const v = b.corpo.linvel(), t = b.corpo.translation(); d.push(v.x, v.y, b.corpo.angvel(), t.x, t.y, b.corpo.rotation()); }
  }
  for (const c of sim.caixas) d.push(c.quebrou ?? -1);
  for (const u of sim.bumpers) d.push(u.batida);
  for (const q of sim.portas) d.push(q.deslize ?? 0);
  return createHash("sha1").update(new Float64Array(d)).digest("base64") + F.assinatura(sim);
}
const falhar = (texto) => { console.log(JSON.stringify({ ...conta, resultado: "DIFERENTE", texto })); process.exit(1); };
let pa, pb;   // (pista nova a cada trio: 1 parte vazia, 2 recomeça com o que sobrou da 1 e tem queda, 3 vazia de novo com outra simulação viva)
const pistasNovas = () => { pa = montarPistaDaBancada(BA, nome); pb = montarPistaDaBancada(BB, nome); };
pistasNovas();
let maximo = 1;
const fatia = (sim) => { if (modo === "nunca") return; let n = 1 + Math.floor(10 ** (sorte() * maximo)); sim.completarCelulas?.(() => --n <= 0); };

// Célula parcial: ou é 0 ou é igual à da grade inteira da base
function conferirParcial(sb, inteira) {
  const c = sb.celulas;
  if (!c) return;
  for (let n = 0; n < 4000; n++) {
    const i = Math.floor(sorte() * c.nx), j = Math.floor(sorte() * c.ny), x = i + Math.round(c.x1 / 15), y = j + Math.round(c.y1 / 15);
    const v = valorDaCelula(c, x, y), w = valorDaCelula(inteira, x, y);
    if (v !== w && v !== 0) falhar(`célula ${i},${j}: ${v} na parcial, ${w} na inteira`);
    conta.celulasConferidas++;
  }
}
// A célula em que cada bolinha está: é onde a confirmação escreve
function conferirDasBolinhas(sb, inteira) {
  const c = sb.celulas;
  if (!c) return;
  for (const b of sb.bolinhas) {
    if (!b.viva) continue;
    const x = Math.floor((b.x - c.x1) / 15) + c.x1 / 15, y = Math.floor((b.y - c.y1) / 15) + c.y1 / 15;
    const v = valorDaCelula(c, x, y), w = valorDaCelula(inteira, x, y);
    if (v !== w && v !== 0) falhar(`célula da bolinha ${b.id}: ${v} na candidata, ${w} na inteira`);
    conta.celulasDeBolinha++; if (v) conta.celulasDeBolinhaProntas++;
  }
}
const lugar = A.lugaresDaLargada(pa, 1, 123456789)[0];
// pontos de partida: a largada e o meio de alguns blocos ao longo da pista (como as bandeiras do editor)
const antes = ([x1, y1, x2, y2], [dx, dy]) => [(x1 + x2) / 2 - 60 * dx, (y1 + y2) / 2 - 60 * dy];
const pecas = [...(pa.canhoes || []).slice(0, 2).map((c) => antes(c.gatilho, c.dir)), ...(pa.funis || []).slice(0, 1).map((f) => f.centro)];
const pontos = [null, ...pecas, lugar, ...[0.3, 0.6, 0.9].map((f) => pa.blocos[Math.floor(f * (pa.blocos.length - 1))].entrada?.p).filter(Boolean)];
const corridas = 9, passos = Number(passosArg);
for (let r = 0; r < corridas; r++) {
  if (r && r % 3 !== 1) pistasNovas();
  maximo = [0.3, 0.6, 2.2][Math.floor(r / 3)];
  const ponto = pontos[r % pontos.length], semente = 100000 + Number(sementeArg) * 100 + r, quantas = ponto ? 30 : 200;
  const la = ponto && A.lugaresNoCheckpoint(pa, ponto, 30), lb = ponto && B.lugaresNoCheckpoint(pb, ponto, 30);
  if (ponto && !la.length) continue;
  const op = (l) => ({ quantas: l ? l.length : quantas, semente, lugares: l || null });
  const sa = A.criarSimulacao(RA, pa, op(la));
  const sb = B.criarSimulacao(RB, pb, { ...op(lb), adiarCelulas: r !== 4 });   // (a 5ª é síncrona e herda o que faltar)
  conta.corridas++;
  if (r % 3 === 1 && sb.completarCelulas) conta.recomecosComGradeParcial++;
  // uma segunda simulação da mesma pista, viva ao mesmo tempo: preenche e cai sem atrapalhar
  const outra = r % 3 === 2 ? B.criarSimulacao(RB, pb, { ...op(lb), adiarCelulas: true }) : null;
  const chance = [0.004, 0.02, 0.05][r % 3], largarEm = ponto ? 0 : Math.floor(sorte() * 60), corte = r % 3 === 1 ? 60 + Math.floor(sorte() * 200) : -1000;
  if (sorte() < 0.5) fatia(sb);
  for (let k = 0; k < passos; k++) {
    if (k === largarEm) { A.largar(sa); B.largar(sb); }
    if (sorte() < chance) fatia(outra && sorte() < 0.5 && outra.completarCelulas ? outra : sb);
    if (outra && k === 50) B.derrubarBlocos(outra, new Set([pb.blocos[0].id]));
    if (k === corte || k === corte + 40) {
      const vivas = sa.bolinhas.filter((b) => b.viva), b = vivas[Math.floor(sorte() * vivas.length)];
      const id = b && A.blocoEmbaixo(sa, b.x, b.y);
      if (id != null) {
        conta.quedasDeBloco++; if (sb.completarCelulas) conta.quedasComGradeParcial++;
        A.derrubarBlocos(sa, new Set([id])); B.derrubarBlocos(sb, new Set([id]));
      }
    }
    if (sb.completarCelulas) conta.passosParcial++;
    A.passo(sa); B.passo(sb);
    conta.passos++; conta.comparacoes++;
    if (estado(A, sa) !== estado(B, sb)) falhar(`corrida ${r}, passo ${k + 1}`);
    for (const b of sa.bolinhas) { if (b.voo && b.voo.inicio === sa.passos) conta.voos++; if (b.tubo && b.tubo.inicio === sa.passos) conta.tubos++; }
    if (!sa.blocosCaidos) { conferirDasBolinhas(sb, sa.celulas); if (k % 60 === 0) conferirParcial(sb, sa.celulas); }
  }
  for (const f of sb.celulas?.feitas || []) conta.confirmadas += f;
  A.liberar(sa); B.liberar(sb); if (outra) B.liberar(outra);
}
console.log(JSON.stringify({ ...conta, resultado: "IGUAL" }));
