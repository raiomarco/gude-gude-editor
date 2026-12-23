// Acha, em Node, as peças em que o erro nos lados (Z, não refaz as vizinhas) muda a análise ao soltar, girar e desfazer (ver gestos.mjs); e confirma a sequência
// inteira do controle com as peças de alvos.json. O navegador só roda depois disso.
// uso: node alvos.mjs procurar <pista> [passo[:desde]=3]   mede uma peça a cada `passo`, cada uma com a pista recém-aberta
//      node alvos.mjs confirmar <pista>              a sequência de imagem.mjs com as peças fixas: a Z tem de diferir em soltar, girar e desfazer de cada peça
import { execFileSync, spawn } from "node:child_process";
import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { REFS, pistaDeEstresse, servir } from "./comum.mjs";
import { ACUSAR, GESTOS } from "./gestos.mjs";
os.setPriority(os.constants.priority.PRIORITY_BELOW_NORMAL);
const [modo, pista, passoArg = "3", lado, parte = "0"] = process.argv.slice(2), PARTES = 2, [passo, desde = 0] = passoArg.split(":").map(Number), aqui = (x) => fileURLToPath(new URL(x, import.meta.url));
const ALVOS = JSON.parse(readFileSync(aqui("alvos.json"), "utf8"));
if (lado) {
  const { carregar } = await import("./editor-falso.mjs"), e = await carregar(aqui(`rgba/alvos-${pista}-${modo}/${lado}`)), def = pistaDeEstresse(pista) || e.B.PISTAS_OFICIAIS[pista], l = [];
  const foto = (onde) => l.push({ onde, resto: e.resto(), lados: Buffer.from(Int8Array.from(e.lados())).toString("base64") });
  const sitio = (id) => { const todos = e.b.escolher(0, e.b.quantos()), j = todos.indexOf(id); return { id, grupo: e.b.escolher(j - 10, 20) }; };
  const roda = (id, k) => { for (const g of GESTOS) { if (modo === "procurar" && !["soltar", "girar"].includes(g.nome)) continue; const s = sitio(id); if (g.arrastar) { if (!e.arrastar(id, g.grupo ? s.grupo : [id])) throw new Error("não saiu do lugar"); e.soltar(); } else { e.b.marcar([id]); e.tecla(g.tecla.toLowerCase()); } foto(`${g.nome} ${k}`); for (const x of g.depois) { globalThis.vizinhasCertas = x === "refazer"; e.tecla(x === "refazer" ? "y" : "z", true); foto(`${x} ${g.nome} ${k}`); globalThis.vizinhasCertas = false; } } };
  e.abrir(def);
  if (modo === "confirmar") { foto("abrir"); for (const [k, id] of ALVOS[pista].entries()) roda(id, k); console.log(JSON.stringify(l)); }
  else for (const [i, id] of e.b.escolher(0, e.b.quantos()).entries()) if (i % passo === Number(desde) && Math.floor(i / passo) % PARTES === Number(parte)) { l.length = 0; e.abrir(def); let erro = null; try { roda(id, 0); } catch (x) { erro = x.message; } console.log(JSON.stringify({ id, tipo: e.b.blocos.find((b) => b.id === id)?.tipo, erro, l })); }
  process.exit(0);
}
const srv = await servir(["C", "Z"]), base = aqui(`rgba/alvos-${pista}-${modo}`); rmSync(base, { recursive: true, force: true });
const nomes = (x) => execFileSync("git", ["ls-tree", "-r", "--full-tree", "--name-only", REFS[x]], { encoding: "utf8", windowsHide: true }).split("\n").filter((n) => /\.js$/.test(n) && !n.startsWith("bancada/"));
const EXPORTA = "\nexport const E = { quadro, abrirEditor };\n";
for (const x of ["C", "Z"]) { mkdirSync(path.join(base, x), { recursive: true }); for (const n of nomes(x)) { const c = Buffer.from(await (await fetch(`${srv.origem}/${x}/${n}`)).arrayBuffer()); mkdirSync(path.dirname(path.join(base, x, n)), { recursive: true }); writeFileSync(path.join(base, x, n), n === "editor.js" ? c + EXPORTA : c); } }
srv.fechar();
const um = (x, p = 0) => new Promise((ok, no) => { const f = spawn(process.execPath, [fileURLToPath(import.meta.url), modo, pista, passoArg, x, String(p)], { windowsHide: true, stdio: ["ignore", "pipe", "inherit"] }); let o = ""; f.stdout.on("data", (d) => o += d); f.on("close", (c) => c ? no(new Error(`${x}: código ${c}`)) : ok(o.trim().split("\n").map((q) => JSON.parse(q)))); });
const t0 = Date.now(), [C, Z] = modo === "confirmar" ? await Promise.all([um("C"), um("Z")]) : (await Promise.all([um("C", 0), um("C", 1), um("Z", 0), um("Z", 1)])).reduce((r, l, i) => { r[i >> 1].push(...l); return r; }, [[], []]); rmSync(base, { recursive: true, force: true });
const difere = (a, b) => { if (a.onde !== b.onde || a.resto !== b.resto) throw new Error("fora dos lados também mudou: " + a.onde); const x = Buffer.from(a.lados, "base64"), y = Buffer.from(b.lados, "base64"); let n = 0; for (let i = 0; i < x.length; i++) if (x[i] !== y[i]) n++; return n; };
if (modo === "procurar") {
  const r = C.map((c, i) => ({ id: c.id, tipo: c.tipo, erro: c.erro || Z[i].erro, n: c.erro ? {} : Object.fromEntries(c.l.map((q, k) => [q.onde.replace(/ 0$/, ""), difere(q, Z[i].l[k])])) }));
  const bons = r.filter((x) => !x.erro && ACUSAR.every((a) => x.n[a]));
  console.log(JSON.stringify({ pista, pecas: r.length, comErro: r.filter((x) => x.erro).length, algumaDiferenca: r.filter((x) => Object.values(x.n).some(Boolean)).length, bons: bons.length, segundos: (Date.now() - t0) / 1000 }));
  for (const x of (bons.length ? bons : r.filter((y) => Object.values(y.n).some(Boolean))).slice(0, 25)) console.log(x.id, x.tipo, JSON.stringify(x.n));
  const erros = Object.groupBy(r.filter((x) => x.erro), (x) => x.erro); for (const [k, v] of Object.entries(erros)) console.log(`erro «${k}»: ${v.length}`);
} else {
  const n = C[0].map((q, i) => [q.onde, difere(q, Z[0][i])]), falta = n.filter(([o, x]) => ACUSAR.includes(o.replace(/ \d+$/, "")) && !x).map(([o]) => o);
  console.log(JSON.stringify({ pista, pecas: ALVOS[pista], fotos: n.length, acusadas: n.filter(([, x]) => x).length, faltam: falta, segundos: (Date.now() - t0) / 1000 })); console.log(n.map(([o, x]) => `${o}: ${x}`).join("; "));
  process.exitCode = falta.length ? 1 : 0;
}