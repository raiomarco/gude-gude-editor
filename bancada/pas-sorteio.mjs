// A varredura das pás da base e a da candidata, sozinhas, em cenas sorteadas com roletas sobrepostas: as mesmas chamadas ao Rapier, na mesma ordem.
// uso: node pas-sorteio.mjs <base> <cand> [cenas=4000] [--sem-novas]   (--sem-novas: controle, tira a troca de roleta no meio da varredura)
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs"; import { tmpdir } from "node:os"; import path from "node:path"; import { pathToFileURL } from "node:url";
const [A, B, cenas = 4000] = process.argv.slice(2).filter((x) => !x.startsWith("--")), sem = process.argv.includes("--sem-novas"), T = mkdtempSync(path.join(tmpdir(), "pas-"));
const abrir = async (r, l, troca) => { const d = path.join(T, l); cpSync(r, d, { recursive: true, filter: (f) => !/[\\/]\.git$/.test(f) }); const f = path.join(d, "fisica.js"); writeFileSync(f, troca(readFileSync(f, "utf8")) + "\nexport { varrerPasRapidas as __v, ESCALA as __e };\n"); writeFileSync(path.join(d, "package.json"), '{"type":"module"}'); return import(pathToFileURL(f).href); };
const conta = (t) => { const n = t.replace("outra > q && !lista.includes(n)", sem ? "false" : "outra > q && !lista.includes(n) && (globalThis.NOVAS = (globalThis.NOVAS || 0) + 1)"); if (n === t) throw new Error("não achei a troca de roleta"); return n; };
const a = await abrir(A, "a", (t) => t), b = await abrir(B, "b", conta); let s = 7; const ale = () => { s = (Math.imul(s, 1103515245) + 12345) >>> 0; return s / 2 ** 32; };
let dif = 0, chamadas = 0, voltas = 0;
for (let c = 0; c < cenas; c++) {
  const E = a.__e, lado = 600 + ale() * 2500, nR = 1 + Math.floor(ale() * 12), rot = [], bol = [];
  for (let i = 0; i < nR; i++) { const w = (ale() < 0.5 ? -1 : 1) * (1 + ale() * 14), ang = ale() * 100; rot.push({ centro: [ale() * lado - 900, ale() * lado - 900], cubo: 34, braco: 80 + ale() * 520, pas: 2 + Math.floor(ale() * 7), espessura: 12, omega: w, angulo: ang, anterior: ang - w / 60, caiu: ale() < 0.05 }); }
  for (let i = 0; i < 60; i++) bol.push([ale() * lado * 1.2 - 1000, ale() * lado * 1.2 - 1000, ale() * 4 - 2, ale() * 4 - 2, ale() < 0.06, ale() < 0.06, ale() < 0.06]);
  const rodar = (F) => { const log = [], sim = { passos: 1, rotores: rot.map((r) => ({ ...r, centro: [...r.centro] })), bolinhas: bol.map(([x, y, vx, vy, morta, voo, tubo], n) => { let p = { x: Math.fround(x / E), y: Math.fround(y / E) }, v = { x: Math.fround(vx), y: Math.fround(vy) };
      return { viva: !morta, voo: voo ? {} : null, tubo: tubo ? {} : null, corpo: { translation: () => p, linvel: () => v, setTranslation: (q) => { p = { x: Math.fround(q.x), y: Math.fround(q.y) }; log.push(n, "t", q.x, q.y); }, setLinvel: (q) => { v = { x: Math.fround(q.x), y: Math.fround(q.y) }; log.push(n, "v", q.x, q.y); } } }; }) };
    for (let k = 0; k < 3; k++) { F.__v(sim, { x: 0, y: 0 }); sim.passos++; log.push("|", ...(sim.posicoes || [])); for (const r of sim.rotores) { r.anterior = r.angulo; r.angulo += r.omega / 60; } } return log; };
  const x = rodar(a), y = rodar(b); chamadas += x.filter((v) => v === "t").length; voltas++;
  if (x.length !== y.length || x.some((v, i) => !Object.is(v, y[i]))) dif++;
}
rmSync(T, { recursive: true }); console.log(dif ? "DIFERENTE" : "IGUAL", `${dif} de ${voltas} cenas; ${chamadas} empurrões, ${globalThis.NOVAS || 0} entradas em roleta nova`); process.exit(dif ? 1 : 0);
