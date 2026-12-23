// F145, casos dirigidos: listas de zonas inventadas, em cadeia, com o que uma pista de verdade quase nunca dá:
// vértice a poucos ulps de um ponto da grade, -0, só a direção mudando com o polígono igual, zonas trocadas de ordem, centro em cima do ponto, NaN.
// uso: node bancada/f145/dirigidos.mjs <S|R|mut-...> <semente> <passos> [--parar] [--seco] [--pasta=...]
import { preparar, carregar } from "./arvores.mjs";
import { conferir, novaConta } from "./comparar.mjs";
import { sorteador } from "./edicoes.mjs";
const args = process.argv.slice(2), [nome, semente, n] = args.filter((a) => !a.startsWith("--")), parar = args.includes("--parar");
const pasta = preparar(args.find((a) => a.startsWith("--pasta="))?.slice(8)), V = await carregar(pasta, "V"), C = await carregar(pasta, nome);
const r = sorteador(`dirigidos/${semente}`), ate = (k) => Math.floor(r() * k), um = (l) => l[ate(l.length)];
const f = new Float64Array(1), bits = new BigInt64Array(f.buffer);
const ulps = (v, k) => { if (v === 0) return k ? k * 5e-324 : v; f[0] = v; bits[0] += BigInt(Math.sign(v) * k); return f[0]; };
const naMalha = () => { const v = (ate(13) - 6) * 110; return ulps(v === 0 && r() < 0.5 ? -0 : v, r() < 0.5 ? ate(7) - 3 : 0); }, solto = () => (r() - 0.5) * 1300, numero = () => (r() < 0.6 ? naMalha() : solto());
const ponto = () => [numero(), numero()], unitario = () => { const t = r() < 0.3 ? ate(4) * Math.PI / 2 : r() * 7; return [Math.cos(t), Math.sin(t)]; };
function poligono() {
  if (r() < 0.4) { const [a, b, c, d] = [numero(), numero(), numero(), numero()]; return [[a, b], [c, b], [c, d], [a, d]]; }
  const l = Array.from({ length: 3 + ate(6) }, ponto);
  if (r() < 0.7) { const c = l.reduce((s, q) => [s[0] + q[0] / l.length, s[1] + q[1] / l.length], [0, 0]); l.sort((p, q) => Math.atan2(p[1] - c[1], p[0] - c[0]) - Math.atan2(q[1] - c[1], q[0] - c[0])); }
  return l;
}
const zona = () => { const tipo = um(["fixa", "fixa", "arco", "roleta", "funil3d", "saida"]); return { poligono: poligono(), tipo, dir: r() < 0.03 ? [NaN, 0] : unitario(), centro: ponto(), alvo: ponto(), sentido: um([1, -1]) }; };
const trocarZero = (v) => (v === 0 ? (Object.is(v, -0) ? 0 : -0) : v);
const mudar = {
  direcao: (z) => { z.dir = unitario(); }, centro: (z) => { z.centro = ponto(); }, alvo: (z) => { z.alvo = ponto(); }, sentido: (z) => { z.sentido = -z.sentido; }, tipo: (z) => { z.tipo = um(["fixa", "arco", "roleta", "funil3d", "saida"]); },
  vertice: (z) => { z.poligono[ate(z.poligono.length)] = ponto(); }, andar: (z) => { const [dx, dy] = um([[7, 0], [0, 7], [110, 0], [0, -110], [3, 5]]); z.poligono = z.poligono.map(([x, y]) => [x + dx, y + dy]); },
  ulp: (z) => { const q = um(z.poligono), k = ate(2); q[k] = ulps(q[k], um([-1, 1])); }, zero: (z) => { z.poligono = z.poligono.map(([x, y]) => [trocarZero(x), trocarZero(y)]); },
  ordem: (_, l) => { const i = ate(l.length), j = ate(l.length); [l[i], l[j]] = [l[j], l[i]]; }, tirar: (_, l) => { if (l.length > 1) l.splice(ate(l.length), 1); }, por: (_, l) => { if (l.length < 12) l.splice(ate(l.length + 1), 0, zona()); }, nada: () => {}, tudo: (_, l) => { l.splice(0, l.length, ...Array.from({ length: 1 + ate(8) }, zona)); },
};
let zonas = Array.from({ length: 5 }, zona); const conta = novaConta(), ops = {};
for (let k = 0; k < Number(n); k++) {
  const op = um(Object.keys(mudar)); ops[op] = (ops[op] || 0) + 1;
  zonas = structuredClone(zonas); mudar[op](um(zonas), zonas);   // (objetos novos a cada passo, como na montagem)
  const turbos = r() < 0.2 ? [{ poligono: [ponto(), ponto(), ponto(), ponto()], dir: unitario() }] : [];
  if (args.includes("--seco")) continue;
  if (!conferir(V, C, { zonas, turbos }, conta, { k, op }) && parar) break;
}
console.log(JSON.stringify({ arvore: nome, semente, ...conta, ops }));
console.log(args.includes("--seco") ? "SECO: nada comparado" : conta.diferentes ? `DIFERENTE: ${conta.diferentes} de ${conta.estados} estados` : `IGUAL: ${conta.estados} estados`);
process.exit(conta.diferentes ? 1 : 0);
