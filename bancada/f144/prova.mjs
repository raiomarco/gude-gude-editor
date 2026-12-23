// Prova da F144: edições sorteadas, com a montagem anterior em cadeia (como o
// editor faz), comparadas com a montagem completa da v2.97 por Object.is.
// uso: node prova.mjs <arvore: I|E> <pista> <semente> <edições> [parar]
import path from "node:path";
import { definicaoDaPista } from "../pista.mjs";
const [arvore, id, sementeArg, nArg, parar] = process.argv.slice(2);
const raiz = path.resolve(import.meta.dirname, "../../arvores");
const V = await import(`${raiz}/V/blocos.js`), C = await import(`${raiz}/${arvore}/blocos.js`);
let s = (Number(sementeArg) * 2654435761 + [...id].reduce((h, c) => Math.imul(h, 31) + c.charCodeAt(0) | 0, 7)) >>> 0;
const sorte = () => { s = (s + 0x6d2b79f5) >>> 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const ate = (n) => Math.floor(sorte() * n), um = (l) => l[ate(l.length)];
const copia = (v) => JSON.parse(JSON.stringify(v));
const abrir = (nome) => {
  const d = copia(definicaoDaPista(V, nome));
  if (V.emSequencia(d.blocos)) d.blocos = V.encadear(d.blocos, 1000);
  for (const b of d.blocos) b.params = { ...V.parametrosDoBloco(b.tipo, b.params), giro: V.normalizarGiro(Number(b.params && b.params.giro) || 0) };
  return d;
};
let def = abrir(id);
const N0 = def.blocos.length, tipos = Object.keys(V.BLOCOS);
let historia = [JSON.stringify(def)], onde = 0, quantas = 1000, campo = V.TAMANHO_DO_CAMPO, anterior = null, refAnterior = null;
const novoId = () => Math.max(0, ...def.blocos.map((b) => Number(b.id) || 0)) + 1;
const perto = (b) => { b.x += (sorte() - 0.5) * 60; b.y += (sorte() - 0.5) * 60; };
const giros = [90, -90, 30, 180, 15, 1, 0.5];
const operacoes = {
  mover() { const b = um(def.blocos); if (sorte() < 0.5) perto(b); else { b.x += (sorte() - 0.5) * 1500; b.y += (sorte() - 0.5) * 1500; } },
  girar() { const b = um(def.blocos); b.params.giro = V.normalizarGiro((b.params.giro || 0) + um(giros)); },
  espelhar() { const b = um(def.blocos); b.espelhado = !b.espelhado; },
  apagar() { if (def.blocos.length > Math.max(2, N0 * 0.7)) def.blocos.splice(ate(def.blocos.length), 1); else operacoes.duplicar(); },
  duplicar() { if (def.blocos.length > N0 * 1.2 + 3) return operacoes.apagar(); const b = copia(um(def.blocos)); b.id = novoId(); b.x += 80; b.y += 80; def.blocos.push(b); },
  novo() { if (def.blocos.length > N0 * 1.2 + 3) return operacoes.apagar(); const v = um(def.blocos); def.blocos.push(V.blocoNovo(um(tipos), novoId(), v.x + (sorte() - 0.5) * 500, v.y + (sorte() - 0.5) * 500, um(giros))); },
  desfazer() { if (onde > 0) def = JSON.parse(historia[--onde]); return "historia"; },
  refazer() { if (onde < historia.length - 1) def = JSON.parse(historia[++onde]); return "historia"; },
  reordenar() { const [b] = def.blocos.splice(ate(def.blocos.length), 1); def.blocos.splice(ate(def.blocos.length + 1), 0, b); },
  inverter() { def.blocos.reverse(); },
  encostar() { const a = um(def.blocos), b = um(def.blocos); if (a !== b) { a.x = b.x; a.y = b.y; perto(a); perto(a); } },   // uma dentro da outra
  encaixar() {
    const a = um(def.blocos), b = um(def.blocos); if (a === b) return;
    const saida = V.conexoesDoBloco(b, quantas).saidas[0];
    if (saida && V.conexoesDoBloco(a, quantas).entradas.length) { const r = V.encaixarEntrada(a, saida, quantas); if (r && Number.isFinite(r.x)) Object.assign(a, { x: r.x, y: r.y, params: { ...a.params, giro: r.giro ?? (r.params && r.params.giro) ?? a.params.giro } }); }
  },
  grupo() { const dx = (sorte() - 0.5) * 300, dy = (sorte() - 0.5) * 300, i = ate(def.blocos.length); for (const b of def.blocos.slice(i, i + 20)) { b.x += dx; b.y += dy; } },
  medida() { const b = um(def.blocos), ks = Object.keys(b.params).filter((k) => k !== "giro" && typeof b.params[k] === "number"); if (ks.length) { const k = um(ks); b.params[k] *= um([0.5, 0.9, 1.1, 2]); b.params = { ...V.parametrosDoBloco(b.tipo, b.params), giro: b.params.giro }; } },
  repetirId() { if (def.blocos.length > 1) um(def.blocos).id = um(def.blocos).id; },
  mudarId() { um(def.blocos).id = novoId(); },
  quantas() { quantas = um([1000, 300, 50, 1000]); },
  campo() { campo = um([V.TAMANHO_DO_CAMPO, 0, 2000]); },
  nada() {},
  trocar() { return "trocar"; },
};
const pesos = { mover: 18, girar: 12, espelhar: 3, apagar: 8, duplicar: 7, novo: 5, desfazer: 13, refazer: 7, reordenar: 4, inverter: 0.5, encostar: 8, encaixar: 6, grupo: 3, medida: 4, repetirId: 1, mudarId: 1, quantas: 1, campo: 1, nada: 0.5, trocar: 0.5 };
const total = Object.values(pesos).reduce((a, b) => a + b, 0);
const sortear = () => { let r = sorte() * total; for (const [k, p] of Object.entries(pesos)) if ((r -= p) < 0) return k; return "mover"; };
let prontos = null, voltarPara = null;
globalThis.contarLados = (p) => { prontos = p; };
const R = { arvore, pista: id, semente: Number(sementeArg), edicoes: 0, valores: 0, diferentes: 0, edicoesDiferentes: 0, primeira: null, atalho: 0, completa: 0, copiados: 0, refeitos: 0, comIdRepetido: 0, comParedesTiradas: 0, tiradasMudaram: 0, comMiolos: 0, comPoligonoPequeno: 0, comPoligonoGrande: 0, rapidas: 0, erroNaMontagem: 0, ops: {} };
const t0 = Date.now(), N = Number(nArg);
for (let k = 0; k < N; k++) {
  let op = voltarPara ? "voltar" : sortear();
  const que = voltarPara ? null : operacoes[op]();
  if (voltarPara) { def = voltarPara; voltarPara = null; historia = []; onde = -1; }
  if (que === "trocar") {   // outra pista, com a anterior da de antes; a edição seguinte volta
    voltarPara = def; def = abrir(um(["cima1", "botao-e-porta", "canhoes-4"])); historia = []; onde = -1;
  }
  if (que !== "historia") { historia.length = onde + 1; historia.push(JSON.stringify(def)); if (historia.length > 60) historia.shift(); onde = historia.length - 1; }
  const a = JSON.parse(JSON.stringify(def)), b = JSON.parse(JSON.stringify(def));
  let rapida = null;
  if (sorte() < 0.05) { rapida = C.montarPista(copia(def), { quantas, lados: false, campo, encontros: sorte() < 0.5 }); R.rapidas++; }
  // (a rápida não tem lados: como anterior, tem de cair na conta completa)
  const usada = rapida && sorte() < 0.3 ? rapida : anterior;
  let certa, nova, erroV = null, erroC = null;
  try { certa = V.montarPista(a, { quantas, campo }); } catch (e) { erroV = String(e); }
  prontos = null;
  try { nova = C.montarPista(b, { quantas, campo, anterior: usada }); } catch (e) { erroC = String(e); }
  if (erroV !== erroC) throw new Error(`${id} ${k} ${op}: ${erroV} / ${erroC}`);
  R.edicoes++; R.ops[op] = (R.ops[op] || 0) + 1;
  if (erroV) { R.erroNaMontagem++; def = JSON.parse(historia[onde = 0]); continue; }
  const x = certa.pista, y = nova.pista;
  if (x.paredes.length !== y.paredes.length || x.ladoDasParedes.length !== y.ladoDasParedes.length || x.paredes.length !== y.ladoDasParedes.length) throw new Error(`${id} ${k} ${op}: tamanhos`);
  let dif = 0;
  for (let i = 0; i < x.ladoDasParedes.length; i++) {
    if (!Object.is(x.ladoDasParedes[i], y.ladoDasParedes[i])) dif++;
    for (let c = 0; c < 4; c++) if (!Object.is(x.paredes[i][c], y.paredes[i][c])) throw new Error(`${id} ${k}: parede ${i}`);
  }
  R.valores += x.ladoDasParedes.length;
  if (dif) { R.diferentes += dif; R.edicoesDiferentes++; R.primeira ??= { k, op, dif }; }
  if (prontos) {
    R.atalho++;
    let c = 0; for (let i = 0; i < prontos.length; i++) if (prontos[i] !== undefined) c++;
    R.copiados += c; R.refeitos += prontos.length - c;
  } else R.completa++;
  const ids = def.blocos.map((q) => q.id); if (new Set(ids).size !== ids.length) R.comIdRepetido++;
  if (x.paredesTiradas.length) R.comParedesTiradas++;
  if (refAnterior !== null && refAnterior !== x.paredesTiradas.length) R.tiradasMudaram++;
  refAnterior = x.paredesTiradas.length;
  if ([...nova.chaoDosBlocos.values()].some((q) => q.miolos.length)) R.comMiolos++;
  if (x.pisos.some((q) => q.length < 16)) R.comPoligonoPequeno++;
  if (x.pisos.some((q) => q.length >= 16)) R.comPoligonoGrande++;
  anterior = nova;
  if (dif && parar) break;
}
R.segundos = (Date.now() - t0) / 1000;
console.log(JSON.stringify(R));
