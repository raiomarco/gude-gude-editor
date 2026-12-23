// Onde vai a reanálise em cada sítio do roteiro de tempo (Tudo Caro): peças e paredes que mudaram, lados refeitos e tempo por parte. P e C, em Node.
// uso: node girar.mjs            (Tudo Caro; um processo por versão, um de cada vez)      node girar.mjs - cima4
import { execFileSync } from "node:child_process";
import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { REFS, pistaDeEstresse, servir } from "./comum.mjs";
os.setPriority(os.constants.priority.PRIORITY_BELOW_NORMAL);
const [lado, pista = "tudo-caro"] = process.argv.slice(2), aqui = (x) => fileURLToPath(new URL(x, import.meta.url)), base = aqui("rgba/girar");
const med = (v) => { const s = [...v].sort((a, b) => a - b), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
if (lado && lado !== "-") {
  const ms = () => Number(process.hrtime.bigint()) / 1e6; globalThis.G = { t: {}, n: {}, ms, soma(k, x) { G.t[k] = (G.t[k] || 0) + x; } };
  const { carregar } = await import("./editor-falso.mjs"), e = await carregar(path.join(base, lado)), b = e.b, def = pistaDeEstresse(pista) || e.B.PISTAS_OFICIAIS[pista], r = [];
  e.abrir(def);
  const escolhe = (k, n) => { const t = b.quantos(), i = Math.floor((k + 0.5) * t / n), pega = (ids, id) => { b.marcar(ids); const p = b.mirar(id); b.marcar([]); return !!p; };
    for (let d = 0; d < t; d++) { const j = (i + d) % t, [id] = b.escolher(j, 1), grupo = b.escolher(j - 10, 20); if (pega([id], id) && pega(grupo, id)) return { id, grupo }; } };
  const conta = (acao, k, f) => { const a = b.analise.pista, antes = new Map(b.blocos.map((q) => [q.id, JSON.stringify(q)])), porBloco = (p) => { const m = new Map(); p.paredes.forEach((w, i) => { const id = p.blocoDaParede[i]; m.set(id, (m.get(id) || "") + w.join() + ";"); }); return m; }, pa = porBloco(a); G.t = {}; G.n = {}; f(); const n = b.analise.pista, pn = porBloco(n); let mudou = 0; n.paredes.forEach((w, i) => { const id = n.blocoDaParede[i]; if (pa.get(id) !== pn.get(id)) mudou++; });
    r.push({ acao, k, pecas: b.blocos.filter((q) => antes.get(q.id) !== JSON.stringify(q)).length, de: b.blocos.length, mudou, paredes: n.paredes.length, refeitos: G.n.refeitos ?? n.paredes.length, ...Object.fromEntries(Object.entries(G.t)) }); };
  for (let volta = 0; volta < 6; volta++) for (let k = 0; k < 4; k++) { const s = escolhe(k, 4);
    if (!e.arrastar(s.id, [s.id])) throw new Error("não saiu"); conta("soltar", k, () => e.soltar()); e.tecla("z", true);
    b.marcar([s.id]); conta("girar", k, () => e.tecla("e")); conta("desfazer o girar", k, () => e.tecla("z", true)); if (volta === 0) r.length = 0; }
  console.log(JSON.stringify(r)); process.exit(0);
}
const trocar = (s, de, para) => { if (s.split(de).length !== 2) throw new Error("não achei 1x: " + de); return s.replace(de, () => para); };
const srv = await servir(["P", "C"]); rmSync(base, { recursive: true, force: true });
for (const x of ["P", "C"]) for (const n of execFileSync("git", ["ls-tree", "-r", "--full-tree", "--name-only", REFS[x]], { encoding: "utf8", windowsHide: true }).split("\n").filter((n) => /\.js$/.test(n) && !n.startsWith("bancada/"))) {
  let c = Buffer.from(await (await fetch(`${srv.origem}/${x}/${n}`)).arrayBuffer());
  if (n === "blocos.js") { let s = c.toString("utf8"); const nome = "function ladosDasParedes("; s = trocar(s, nome, "function ladosDasParedes(...a) { const t = G.ms(); const r = lados0(...a); G.soma('lados', G.ms() - t); return r; }\nfunction lados0(");
    if (x === "C") s = trocar(s, "  const c = prontos && caixaDe(faltam);", "  G.n.refeitos = prontos ? faltam.length / 2 : paredes.length;\n  const c = prontos && caixaDe(faltam);"); c = Buffer.from(s); }
  if (n === "editor.js") c = Buffer.from(c.toString("utf8") + `
{ const m = {}; for (const [k, f] of Object.entries({ choquesNoAr: avisarChoquesNoAr, historico: anotarMudanca, chave: chaveDaMontagem, campo: conferirCampo, setas: prepararSetas, situacao: mostrarSituacao })) m[k] = (...a) => { const t = G.ms(); try { return f(...a); } finally { G.soma(k, G.ms() - t); } };
  avisarChoquesNoAr = m.choquesNoAr; anotarMudanca = m.historico; conferirCampo = m.campo; prepararSetas = m.setas; mostrarSituacao = m.situacao;
  const _r = reanalisar; reanalisar = function () { const t = G.ms(); try { return _r(); } finally { G.soma("reanalisar", G.ms() - t); } }; }
export const E = { quadro, abrirEditor };\n`);
  const a = path.join(base, x, n); mkdirSync(path.dirname(a), { recursive: true }); writeFileSync(a, c);
}
srv.fechar();
const saida = Object.fromEntries(["P", "C"].map((x) => [x, JSON.parse(execFileSync(process.execPath, [fileURLToPath(import.meta.url), x, pista], { encoding: "utf8", windowsHide: true, maxBuffer: 1e8, stdio: ["ignore", "pipe", "inherit"] }).trim().split("\n").at(-1))])); rmSync(base, { recursive: true, force: true });
const T = ["reanalisar", "lados", "choquesNoAr", "historico", "campo", "setas", "situacao"];
console.log("| Ação | Sítio | Peças que mudam | Paredes que mudam | Lados refeitos na C | " + T.map((t) => `${t} P → C (ms)`).join(" | ") + " |\n|" + "---|".repeat(5 + T.length));
for (const [q, l] of Map.groupBy(saida.C, (x) => x.acao + "|" + x.k)) { const p = saida.P.filter((x) => x.acao + "|" + x.k === q), z = l[0]; console.log(`| ${q.replace("|", " | ")} | ${z.pecas} de ${z.de} | ${z.mudou} de ${z.paredes} | ${z.refeitos} | ${T.map((t) => `${med(p.map((x) => x[t] || 0)).toFixed(1)} → ${med(l.map((x) => x[t] || 0)).toFixed(1)}`).join(" | ")} |`); }
