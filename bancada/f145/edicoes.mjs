// F145: edições sorteadas com semente, no jeito do editor. Cada edição devolve um ou mais estados (os quadros do arrasto e o soltar).
import { definicaoDaPista } from "../pista.mjs";
export const PESADAS = ["tudo-caro", "cima4", "canhoes-198", "longa", "funis", "roletas", "diagonal", "diagonal-200", "diagonal-602"];
export const LEVES = ["cima1", "cima2", "cima3", "canhoes-4", "canhoes-8", "canhoes-16", "apocalipse", "botao-e-porta", "bumper-e-caixa", "canhoes-cruzados", "funil-com-pinos", "pecas-v25", "portal-e-encontro", "bumper-espelho", "bumper-lado",
  "portal-s", "portal-legado", "parede-em-pedacos", "ccd-rapidas", "leitura-copia", "arena-tamanho", "arena-turbo", "arena-fixa", "arena-quique-zero", "arena-quebra", "leitura-portal"];
const copia = (v) => JSON.parse(JSON.stringify(v));
export function abrir(B, id) {
  const d = copia(definicaoDaPista(B, id));
  if (B.emSequencia(d.blocos)) d.blocos = B.encadear(d.blocos, 1000);
  for (const b of d.blocos) b.params = { ...B.parametrosDoBloco(b.tipo, b.params), giro: B.normalizarGiro(Number(b.params && b.params.giro) || 0) };
  return d;
}
export const montar = (B, def) => B.montarPista(copia(def), { quantas: 1000, lados: false, campo: B.TAMANHO_DO_CAMPO, encontros: false }).pista;   // (lados e encontros só mexem em parede)
export function sorteador(texto) {
  let s = [...String(texto)].reduce((h, c) => Math.imul(h, 31) + c.charCodeAt(0) | 0, 7) >>> 0;
  return () => { s = (s + 0x6d2b79f5) >>> 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const PESOS = { arrastar: 24, grupo: 9, girar: 12, apagar: 9, desfazer: 13, refazer: 8, duplicar: 7, encostar: 7, medida: 5, espelhar: 3, reordenar: 3, inverter: 0.5, trocar: 0.5, chave: 1 };
// gera [operação, definição, ligada?]
export function* editar(B, id, semente, edicoes) {
  const r = sorteador(`${id}/${semente}`), ate = (n) => Math.floor(r() * n), um = (l) => l[ate(l.length)], meio = (t) => (r() - 0.5) * t;
  let def = abrir(B, id), historia = [copia(def)], onde = 0;
  const N0 = def.blocos.length, novoId = () => Math.max(0, ...def.blocos.map((b) => Number(b.id) || 0)) + 1;
  const total = Object.values(PESOS).reduce((a, b) => a + b, 0);
  const sortear = () => { let v = r() * total; for (const [k, p] of Object.entries(PESOS)) if ((v -= p) < 0) return k; return "arrastar"; };
  yield ["abrir", def, true];
  for (let k = 0; k < edicoes; k++) {
    let op = sortear();
    if (op === "apagar" && def.blocos.length <= Math.max(1, N0 * 0.7)) op = "duplicar";
    if (op === "duplicar" && def.blocos.length > N0 * 1.2 + 3) op = "apagar";
    if (op === "desfazer" || op === "refazer") {
      onde = Math.max(0, Math.min(historia.length - 1, onde + (op === "desfazer" ? -1 : 1)));
      def = copia(historia[onde]); yield [op, def, true]; continue;
    }
    if (op === "chave") { yield ["desligar", def, false]; yield ["ligar", def, true]; continue; }
    if (op === "trocar") { yield ["trocar", abrir(B, um(["cima1", "botao-e-porta", "canhoes-4"])), true]; yield ["voltar", def, true]; continue; }
    const b = um(def.blocos), i = ate(def.blocos.length);
    if (op === "arrastar" || op === "grupo") {
      const alvos = op === "grupo" ? def.blocos.slice(i, i + 20) : [b], origem = alvos.map((q) => [q.x, q.y]), longe = r() < 0.4 ? 900 : 60, so = r();   // (às vezes só na horizontal ou só na vertical, como com Shift)
      let dx = 0, dy = 0;
      for (let q = 1 + ate(4); q >= 0; q--) {
        if (so > 0.15) dx += meio(longe); if (so < 0.85) dy += meio(longe);
        alvos.forEach((a, n) => { a.x = origem[n][0] + dx; a.y = origem[n][1] + dy; });
        if (!q) alvos.forEach((a) => { a.x = Math.round(a.x); a.y = Math.round(a.y); });
        yield [op + (q ? ":quadro" : ":soltar"), def, true];
      }
    } else {
      if (op === "girar") b.params.giro = B.normalizarGiro((b.params.giro || 0) + um([90, -90, 180, 30, 45, 15, 1, 0.5]));
      else if (op === "apagar") def.blocos.splice(i, 1);
      else if (op === "duplicar") def.blocos.push({ ...copia(b), id: novoId(), x: b.x + 80, y: b.y + 80 });
      else if (op === "encostar") { const c = um(def.blocos); b.x = c.x + meio(80); b.y = c.y + meio(80); }   // (uma dentro da outra: as zonas se cruzam)
      else if (op === "medida") { const ks = Object.keys(b.params).filter((q) => q !== "giro" && typeof b.params[q] === "number"); if (ks.length) { b.params[um(ks)] *= um([0.5, 0.9, 1.1, 2]); b.params = { ...B.parametrosDoBloco(b.tipo, b.params), giro: b.params.giro }; } }
      else if (op === "espelhar") b.espelhado = !b.espelhado;
      else if (op === "reordenar") { const [q] = def.blocos.splice(i, 1); def.blocos.splice(ate(def.blocos.length + 1), 0, q); }
      else if (op === "inverter") def.blocos.reverse();
      yield [op, def, true];
    }
    historia.length = onde + 1; historia.push(copia(def)); if (historia.length > 40) historia.shift(); onde = historia.length - 1;
  }
}
