import { RAIO, lugaresNoCheckpoint } from "../../fisica.js";
import { criarProgressoNoCaminho, segmentosDoCaminho, indiceDaFrente } from "../../progresso.js";

// 02/12 — Para medir o surgimento sem contato, as bolinhas começam
// adiante. Reusa as fileiras válidas do checkpoint e evita sobrepor duas.
export function lugaresNaFrente(pista, quantas) {
  if (!quantas) return [];
  const caminho = segmentosDoCaminho(pista.caminho), fim = caminho.at(-1).ate;
  const progresso = criarProgressoNoCaminho(pista), lado = RAIO * 2.2, grade = new Map(), lugares = [];
  const amostras = 26;
  let indice = 0;
  for (let k = 0; k < amostras && lugares.length < quantas; k++) {
    const p = fim * (0.30 + 0.59 * k / (amostras - 1));
    indice = indiceDaFrente(caminho, indice, p);
    const s = caminho[indice], t = (p - s.de) / s.l;
    const candidatos = lugaresNoCheckpoint(pista, [s.x + s.dx * t, s.y + s.dy * t], 240);
    for (const q of candidatos) {
      if (lugares.length === quantas) break;
      if (progresso(q) < fim * 0.25) continue;
      const [x, y] = q, i = Math.floor(x / lado), j = Math.floor(y / lado);
      let sobrepoe = false;
      for (let a = i - 1; a <= i + 1 && !sobrepoe; a++) {
        for (let b = j - 1; b <= j + 1; b++) {
          const lista = grade.get(`${a},${b}`);
          if (lista?.some(([u, v]) => Math.hypot(x - u, y - v) < lado)) { sobrepoe = true; break; }
        }
      }
      if (sobrepoe) continue;
      const chave = `${i},${j}`;
      if (!grade.has(chave)) grade.set(chave, []);
      grade.get(chave).push(q);
      lugares.push(q);
    }
  }
  return lugares;
}
