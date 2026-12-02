// 02/12 — A largada é a das oficiais. A parede da bancada dá um tranco
// para medir uma rajada no mesmo passo, além das mortes espalhadas.
import { PISTAS_OFICIAIS, distanciaNoCaminho } from "../blocos.js";

export const SEMENTE = 123456789, PASSOS_DO_ESTRESSE = 300;
export const AVANCO_DO_ESTRESSE = (passo) => passo <= 60 ? passo * 3.65 : 219 + (passo - 60) * 7.4 + (passo >= 137 ? 350 : 0);
export const METODOS = {
  a: { estrategia: "ingenua", rota: "linear", rastro: "inteiro" },
  acumulada: { estrategia: "acumulada" },
  janela: { estrategia: "janela" },
  raster: { estrategia: "raster" },
  b: { estrategia: "grade" },
  c: { estrategia: "baldes" },
  d: { estrategia: "grade", retirada: "fila" },
  e: { estrategia: "grade", retirada: "pool" },
  f: { estrategia: "grade", fade: "sprite" },
};
export function opcoesDaParede(pista, metodo, ritmoReal = false) {
  return { ...METODOS[metodo], timerNaLargada: true, avanco: ritmoReal ? null : AVANCO_DO_ESTRESSE,
    consultaIngenua: (p) => distanciaNoCaminho(pista, p) };
}

export function definicao(id) {
  if (id !== "longa") return PISTAS_OFICIAIS[id];
  const fileiras = 31;
  const blocos = [...PISTAS_OFICIAIS.cima4.blocos.slice(0, 2)];
  for (let i = 0; i < fileiras; i++) {
    for (let j = 0; j < 3; j++) blocos.push({ tipo: "zigue", params: { raio: 480, angulo: 55, vezes: 6 } });
    if (i < fileiras - 1) blocos.push({ tipo: "curva", params: { raio: 1300, angulo: 180, lado: i % 2 } });
  }
  blocos.push({ tipo: "final" });
  return { nome: "Pista longa F8", modo: "cima", blocos: blocos.map((b, i) => ({ ...b, id: i + 1 })) };
}
export const percentil = (valores, p) => [...valores].sort((a, b) => a - b)[Math.floor((valores.length - 1) * p)];
export function tempos(valores) {
  return { media: valores.reduce((a, b) => a + b, 0) / valores.length, p50: percentil(valores, 0.5),
    p95: percentil(valores, 0.95), p99: percentil(valores, 0.99), max: Math.max(...valores),
    n: valores.length, acima: valores.filter((v) => v > 16.7).length };
}
