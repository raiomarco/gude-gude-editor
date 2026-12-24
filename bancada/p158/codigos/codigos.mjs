// P158, prova 4: a árvore gera e lê o mesmo código da v2.97? Imprime uma linha por conta (código, recusa ou resumo); quem compara é o comparar.mjs.
// uso: node bancada/p158/codigos/codigos.mjs <pasta da árvore> <pista>
import { createHash } from "node:crypto"; import { existsSync, readFileSync } from "node:fs"; import path from "node:path"; import { pathToFileURL } from "node:url";
import { definicaoDaPista } from "../../pista.mjs";
const [arv, idArg] = process.argv.slice(2), id = idArg.replace(/\+$/, ""), imp = (f) => import(pathToFileURL(path.join(path.resolve(arv), f)).href), B = await imp("blocos.js"), C = await imp("codigo.js");
const h = (v) => createHash("sha256").update(JSON.stringify(v, (_, x) => Object.is(x, -0) ? "-0" : x === undefined ? "indef" : x instanceof Set ? ["Set", ...x] : x instanceof Map ? ["Map", ...x] : x)).digest("base64").slice(0, 16);
// (msDosEncontros é relógio; chaoDosBlocos é guardado interno da lados-perto)
const limpa = ({ chaoDosBlocos, ...a }) => ({ ...a, pista: { ...a.pista, msDosEncontros: 0 } });
const l = [], tentar = (nome, f) => { let r; try { r = f(); } catch (e) { r = "RECUSA " + e.constructor.name + ": " + e.message; } l.push(nome + " = " + r); return r; };
const ler = (nome, c) => { for (const paraEditar of [false, true]) tentar(`${nome} ler${paraEditar ? " para editar" : ""}`, () => { const q = C.lerPista(c, { paraEditar }); return h([q.pista, limpa(q.analise), q.grande]); }); };
const def = structuredClone(definicaoDaPista(B, id));
if (idArg.endsWith("+")) { def.nome = "Aparada"; def.blocos = [...def.blocos.filter((q) => q.tipo === "final"), ...def.blocos.filter((q) => q.tipo !== "final")].slice(0, 150); if (id === "diagonal-602") def.blocos = def.blocos.slice(0, 40); }   // (id+ : com nome e até 150 peças)
const fazer = (nome, d, o) => { const c = tentar(nome, () => C.codificar(d, "Felps", o)); if (!c.startsWith("RECUSA")) ler(nome, c); };
fazer("código", def); fazer("código de novo", def);
for (const so of ["antigo", "curto", "aritmetico", "formato9"]) fazer("só " + so, def, { so });
// (uma peça andou, voltou, e a ordem das peças mudou: o que o codificador guarda não pode vazar de uma pista para a outra)
const k = def.blocos.length >> 1, d2 = structuredClone(def); if (Number.isFinite(d2.blocos[k].x)) { d2.blocos[k].x += 37; fazer("peça movida", d2); d2.blocos[k].x -= 37; fazer("peça de volta", d2); d2.blocos.reverse(); fazer("ordem trocada", d2); }
const txt = new URL(`../../pistas-estresse/${id}.txt`, import.meta.url); if (existsSync(txt)) ler("código do acervo", readFileSync(txt, "utf8").trim());
console.log(l.join("\n"));
