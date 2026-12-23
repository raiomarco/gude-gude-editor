// F145, a medida que decide: quanto prepararSetas custa por quadro do arrasto de 1 bloco, na v2.97 (V e V2), na base (A), sem cache (S) e com reuso (R).
// Todas recebem a mesma montagem em cada quadro. A ordem inverte de um quadro para o outro (A/B/B/A) e roda a cada dois.
// uso: node bancada/f145/medir.mjs [pistas] [quadros] [--pasta=...] [--seco]   (--seco: confere que o roteiro roda; não mostra tempo nenhum)
import os from "node:os";
import { preparar, carregar, blocosDe, fisicaDe } from "./arvores.mjs";
import { abrir, montar } from "./edicoes.mjs";
const args = process.argv.slice(2), [quais = "tudo-caro,cima4,canhoes-198", nq = "48"] = args.filter((a) => !a.startsWith("--")), seco = args.includes("--seco");
const pasta = preparar(args.find((a) => a.startsWith("--pasta="))?.slice(8)), nomes = ["V", "A", "S", "R", "V2"];
const B = await blocosDe(pasta, "V"), F = await fisicaDe(pasta, "V"), T = {}; for (const n of nomes) T[n] = await carregar(pasta, n);
const ordenar = (l) => [...l].sort((a, b) => a - b), q = (l, p) => +ordenar(l)[Math.min(l.length - 1, Math.floor(l.length * p))].toFixed(3), load = () => +os.loadavg()[0].toFixed(1);
const resumo = {}; let ralo = 0;
for (const id of quais.split(",")) {
  const def = abrir(B, id), n = def.blocos.length, tempos = Object.fromEntries(nomes.map((k) => [k, []])), antes = load(), AQUECER = seco ? 1 : 12;
  let pista = null;
  for (let k = 0; k < Number(nq) + AQUECER; k++) {
    const b = def.blocos[Math.floor((((k >> 4) % 3) + 0.5) * n / 3)]; b.x += 7; b.y += 3;   // (três blocos, um por vez, 16 quadros cada)
    pista = montar(B, def);
    const giro = (k >> 1) % nomes.length, ordem = [...nomes.slice(giro), ...nomes.slice(0, giro)]; if (k & 1) ordem.reverse();
    for (const nome of ordem) { const t = performance.now(), l = T[nome].preparar(pista); const ms = performance.now() - t; ralo += l.length; if (k >= AQUECER) tempos[nome].push(ms); }
  }
  // as partes da v2.97, cada uma sozinha, sobre a última montagem
  const cand = [], unicos = [], partes = { grade: [], dentroDoPoligono: [], chaveDeTexto: [], direcao: [], chaveNumerica: [] }, vistos = new Set();
  for (const z of pista.zonas) {
    const xs = z.poligono.map((p) => p[0]), ys = z.poligono.map((p) => p[1]), x2 = Math.max(...xs), y1 = Math.min(...ys), y2 = Math.max(...ys);
    for (let x = Math.ceil(Math.min(...xs) / 110) * 110; x <= x2; x += 110) for (let y = Math.ceil(y1 / 110) * 110; y <= y2; y += 110) { cand.push([x, y, z.poligono]); const c = x + "," + y; if (!vistos.has(c) && B.dentroDoPoligono(x, y, z.poligono)) { vistos.add(c); unicos.push([x, y]); } }
  }
  const cron = (nome, f) => { const t = performance.now(); f(); partes[nome].push(performance.now() - t); };
  for (let k = 0; k < (seco ? 6 : 21); k++) {
    let direcao; cron("grade", () => { direcao = F.direcoesDaPista(pista); });
    cron("dentroDoPoligono", () => { for (const [x, y, p] of cand) if (B.dentroDoPoligono(x, y, p)) ralo++; });
    cron("chaveDeTexto", () => { const s = new Set(); for (const [x, y] of cand) { const c = x + "," + y; if (!s.has(c)) s.add(c); } ralo += s.size; });
    cron("direcao", () => { for (const [x, y] of unicos) ralo += direcao(x, y).ux; });
    cron("chaveNumerica", () => { const s = new Map(); for (const [x, y] of cand) { const c = (x / 110) * 65536 + y / 110; if (!s.has(c)) s.set(c, 1); } ralo += s.size; });
  }
  const m = Object.fromEntries(nomes.map((k) => [k, q(tempos[k], 0.5)])), queda = (de, para) => +(100 * (1 - m[para] / m[de])).toFixed(1);
  if (seco) { console.log(`${id}: rodou; ${[...nomes.map((k) => tempos[k]), ...Object.values(partes)].every((l) => l.length && l.every(Number.isFinite)) ? "todas as séries preenchidas" : "FALTOU SÉRIE"}`); continue; }
  resumo[id] = m;
  console.log(JSON.stringify({ pista: id, blocos: n, zonas: pista.zonas.length, candidatos: cand.length, pontos: unicos.length, quadros: Number(nq), mediana: m, p90: Object.fromEntries(nomes.map((k) => [k, q(tempos[k], 0.9)])),
    ruidoVcontraV2: queda("V", "V2"), quedaDaBase: { S: queda("A", "S"), R: queda("A", "R") }, quedaDaV297: { A: queda("V", "A"), S: queda("V", "S"), R: queda("V", "R") }, partesDaV297: Object.fromEntries(Object.entries(partes).map(([k, l]) => [k, q(l.slice(5), 0.5)])), load1: [antes, load()] }));
}
const c = resumo["tudo-caro"];
if (c) console.log("DECISÃO (Tudo Caro): " + (c.A < 4 ? `PARE. A base já faz em ${c.A} ms (< 4): só a medição, sem PR.` : 1 - c.S / c.A >= 0.6 ? `fica só o 1º commit (32cb1bec), sem cache: ${c.A} -> ${c.S} ms.` : 1 - c.R / c.A >= 0.6 ? `ficam os dois commits: sem cache dá ${c.S} ms, com reuso ${c.R} ms (base ${c.A}).` : `nenhuma chega a 60%: base ${c.A}, S ${c.S}, R ${c.R} ms. Volta para a liderança.`));
console.error(`(ralo ${ralo})`);
