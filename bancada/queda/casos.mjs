import { agendar } from "./agendador.mjs";

export const PISTAS_DE_QUEDA = [
  "cima1", "cima2", "cima3", "cima4", "portal-e-encontro", "canhoes-cruzados", "funil-com-pinos", "apocalipse", "freio-e-barreira",
];

export function agendaDaProva(analise, B, F) {
  // Passo fixo para o primeiro corte. Nas pistas curtas há mais tempo entre
  // cortes para atravessar as peças. Nas oficiais percorremos a pista toda.
  const primeiraQueda = 120;
  const intervalo = Math.max(1, Math.min(100, Math.floor(600 / (analise.pista.blocos.length - 1))));
  return agendar(analise, B, F.PASSO, { primeiraQueda, intervalo });
}

export function opcoesDaProva(id, pista, F, quantas, semente) {
  const sondas = [];
  const antes = ([x1, y1, x2, y2], [dx, dy]) => [(x1 + x2) / 2 - 45 * dx, (y1 + y2) / 2 - 45 * dy];
  // Algumas bolinhas começam perto das peças nas pistas de teste. Assim
  // ainda há voo, portal e funil mesmo quando a fila da largada perde o chão.
  if (id === "portal-e-encontro") for (const a of pista.portais) sondas.push(antes(a.linha, a.dir));
  if (id === "canhoes-cruzados") for (const c of pista.canhoes) sondas.push(antes(c.gatilho, c.dir));
  if (id === "funil-com-pinos") for (const f of pista.funis) sondas.push(f.centro);
  const lugares = sondas.length ? [...F.lugaresDaLargada(pista, quantas, semente).slice(sondas.length), ...sondas] : null;
  return { quantas, semente, lugares };
}
