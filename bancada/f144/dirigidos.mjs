// Casos escolhidos a dedo, cada um contra a v2.97 (Object.is em todos os lados).
import path from "node:path";
import { definicaoDaPista } from "../pista.mjs";
const raiz = path.resolve(import.meta.dirname, "../../arvores");
const V = await import(`${raiz}/V/blocos.js`), C = await import(`${raiz}/I/blocos.js`);
const copia = (v) => structuredClone(v);
let prontos; globalThis.contarLados = (p) => { prontos = p; };
let casos = 0, valores = 0, falhas = 0; const uso = { copiados: 0, refeitos: 0, completa: 0 };
function conferir(nome, def, anterior, o = {}) {
  prontos = null;
  const certa = V.montarPista(copia(def), { quantas: 1000, ...o }).pista, nova = C.montarPista(copia(def), { quantas: 1000, ...o, anterior });
  const a = certa.ladoDasParedes, b = nova.pista.ladoDasParedes;
  const igual = a.length === b.length && a.every((v, i) => Object.is(v, b[i])) && certa.paredes.every((w, i) => w.every((v, k) => Object.is(v, nova.pista.paredes[i][k])));
  casos++; valores += a.length; if (!igual) { falhas++; console.log("DIFERENTE", nome); }
  if (prontos) for (const v of prontos) v === undefined ? uso.refeitos++ : uso.copiados++; else uso.completa++;
  return nova;
}
const livre = (id) => { const d = copia(definicaoDaPista(V, id)); if (V.emSequencia(d.blocos)) d.blocos = V.encadear(d.blocos, 1000); return d; };
const nomes = ["cima1", "cima2", "cima3", "canhoes-4", "canhoes-16", "apocalipse", "botao-e-porta", "canhoes-cruzados", "funil-com-pinos", "pecas-v25", "portal-e-encontro", "portal-s", "diagonal"];
const defs = nomes.map(livre), prontas = defs.map((d) => C.montarPista(copia(d)));
const parte = process.argv[2];   // "cruzado" ou o nome de uma pista
// qualquer pista como anterior de qualquer outra (ids repetidos entre elas)
if (parte === "cruzado") nomes.forEach((x, i) => nomes.forEach((y, j) => conferir(`${y} depois de ${x}`, defs[j], prontas[i])));
nomes.forEach((n, i) => {
  if (n !== parte) return;
  const d = defs[i], p = prontas[i];
  conferir(n + " anterior sem lados", d, C.montarPista(copia(d), { lados: false }));
  conferir(n + " anterior sem encontros", d, C.montarPista(copia(d), { encontros: false }));
  for (const quantas of [1, 50, 300]) conferir(n + " quantas", d, p, { quantas });
  conferir(n + " campo", d, p, { campo: 500 });
  conferir(n + " vazia antes", d, C.montarPista({ blocos: [] }));
  conferir(n + " vazia depois", { blocos: [] }, p);
  conferir(n + " invertida", { ...d, blocos: copia(d.blocos).reverse() }, p);
  conferir(n + " todos com o mesmo id", { ...d, blocos: copia(d.blocos).map((b) => ({ ...b, id: 1 })) }, p);
  conferir(n + " sem id", { ...d, blocos: copia(d.blocos).map(({ id, ...b }) => b) }, p);
  d.blocos.slice(0, 40).forEach((b, k) => {
    const com = (f) => { const e = copia(d); f(e.blocos[k], e.blocos); return e; };
    const ap = conferir(n + " apagar", com((_, l) => l.splice(k, 1)), p); conferir(n + " voltar", d, ap);
    for (const v of [NaN, -0]) { const m = conferir(`${n} x=${v}`, com((q) => { q.x = v; }), p); conferir(n + " voltar", d, m); conferir(n + " de novo", com((q) => { q.x = v; }), m); }
    conferir(n + " id texto", com((q) => { q.id = String(q.id); }), p);
    // cada vizinha encostada em outra, de 6 em 6 px (o corte dos encontros vai mudando)
    if (d.blocos.length <= 40) { let ant = p; for (let s = 0; s < 5; s++) { const o = d.blocos[(k + 1) % d.blocos.length]; ant = conferir(n + " encostar", com((q) => { q.x = o.x + s * 6; q.y = o.y + s * 6; }), ant); } }
  });
});
console.log(JSON.stringify({ parte, casos, valores, falhas, ...uso }));
if (falhas) process.exit(1);
